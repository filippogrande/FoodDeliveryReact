// screens/HomeScreen.js
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Text, View, StyleSheet, Image, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { getSid } from '../utilities/sidService';
import { fetchOrders } from '../utilities/fetchOrders';
import { fetchSingleMenu } from '../utilities/fetchSingleMenu';
import { fetchMenuImage } from '../utilities/fetchMenuImage';
import { purchaseMenu } from '../utilities/purchaseService';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchMenus } from '../utilities/fetchMenus.js';
import { getUserLocation } from '../utilities/Location.js';
import { getUserFormattedAddress } from '../utilities/userAddress.js';
import { calculateTimeRemaining, formatTimestamp } from '../utilities/deliveryUtils.js';
import useHeaderWithAddress from '../hooks/useHeaderWithAddress.js';

// Utility per calcolare la regione che contiene tutti i punti
const calculateRegionForPoints = (points) => {
  if (!points || points.length === 0) return null;
  
  const validPoints = points.filter(point => 
    point && 
    typeof point.latitude === 'number' && 
    typeof point.longitude === 'number' &&
    !isNaN(point.latitude) && 
    !isNaN(point.longitude)
  );
  
  if (validPoints.length === 0) return null;
  
  let minLat = validPoints[0].latitude;
  let maxLat = validPoints[0].latitude;
  let minLng = validPoints[0].longitude;
  let maxLng = validPoints[0].longitude;
  
  validPoints.forEach(point => {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLng = Math.min(minLng, point.longitude);
    maxLng = Math.max(maxLng, point.longitude);
  });
  
  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;
  const deltaLat = Math.max(maxLat - minLat, 0.005) * 1.3; // Padding del 30%
  const deltaLng = Math.max(maxLng - minLng, 0.005) * 1.3;
  
  return {
    latitude: centerLat,
    longitude: centerLng,
    latitudeDelta: deltaLat,
    longitudeDelta: deltaLng,
  };
};

const HomeScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [nearestMenu, setNearestMenu] = useState(null);
  const [nearestMenuImage, setNearestMenuImage] = useState(null);
  const nav = useNavigation();
  const mapRef = useRef(null);

  // Usa il custom hook per l'header con indirizzo
  const { userAddress } = useHeaderWithAddress('Home', {
    headerRight: () => (
      <TouchableOpacity onPress={manualRefresh} style={{ paddingHorizontal: 12, paddingVertical: 8 }} accessibilityLabel="Aggiorna">
        <Ionicons name="refresh" size={24} color="tomato" />
      </TouchableOpacity>
    ),
  });

  // Carica il menù più vicino dalla lista dei menù (usando fetchMenus)
  const loadNearestMenu = useCallback(async () => {
    try {
      let cachedMenu = await AsyncStorage.getItem('nearestMenu');
      let cachedMenuImage = await AsyncStorage.getItem('nearestMenuImage');
      if (cachedMenu && cachedMenuImage) {
        setNearestMenu(JSON.parse(cachedMenu));
        setNearestMenuImage(cachedMenuImage);
        return;
      }
      const menus = await fetchMenus();
      if (menus && menus.length > 0) {
        const nearestMenuDetails = menus[0]; // Usa il primo menu disponibile
        setNearestMenu(nearestMenuDetails);
        const imageUrl = await fetchMenuImage(nearestMenuDetails.mid);
        setNearestMenuImage(imageUrl);
        await AsyncStorage.setItem('nearestMenu', JSON.stringify(nearestMenuDetails));
        await AsyncStorage.setItem('nearestMenuImage', imageUrl || '');
      } else {
        console.warn('Nessun menu disponibile dalla API');
        setNearestMenu(null);
        setNearestMenuImage(null);
      }
    } catch (e) {
      console.error('Errore nel caricamento del menu più vicino:', e);
      setNearestMenu(null);
      setNearestMenuImage(null);
    }
  }, []);

  // Carica solo lo stato dell'ordine ogni 5 secondi
  useEffect(() => {
    let intervalId;
    let isMounted = true;

    const loadOrderStatus = async () => {
      try {
        // Recupera SID e UID
        const userData = await getSid();
        if (!userData || !userData.sid || !userData.uid) {
          throw new Error('SID o UID non disponibili.');
        }
        // Recupera gli ordini
        const orders = await fetchOrders();
        // Trova l'ordine in consegna
        const onDeliveryOrder = orders.find(order => order.status === 'ON_DELIVERY');
        if (isMounted) {
          setCurrentOrder(onDeliveryOrder || null);
        }
        // Carica il menù più vicino solo se non già presente
        if (!nearestMenu) {
          await loadNearestMenu();
        }
      } catch (error) {
        console.error('Errore nel caricamento stato ordine:', error);
        if (isMounted) {
          setCurrentOrder(null);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadOrderStatus();
    intervalId = setInterval(loadOrderStatus, 5000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [nearestMenu, loadNearestMenu]);

  // useEffect per aggiornare la mappa quando cambia la posizione del delivery man
  useEffect(() => {
    if (!currentOrder || currentOrder.status !== 'ON_DELIVERY' || !mapRef.current) {
      return;
    }

    const validMarkers = [];
    
    if (currentOrder.deliveryLocation?.lat && currentOrder.deliveryLocation?.lng) {
      validMarkers.push({
        latitude: currentOrder.deliveryLocation.lat,
        longitude: currentOrder.deliveryLocation.lng
      });
    }
    
    if (currentOrder.restaurantLocation?.lat && currentOrder.restaurantLocation?.lng) {
      validMarkers.push({
        latitude: currentOrder.restaurantLocation.lat,
        longitude: currentOrder.restaurantLocation.lng
      });
    }
    
    if (currentOrder.currentPosition?.lat && currentOrder.currentPosition?.lng) {
      validMarkers.push({
        latitude: currentOrder.currentPosition.lat,
        longitude: currentOrder.currentPosition.lng
      });
    }

    console.log('Aggiornamento mappa HomeScreen con punti:', validMarkers); // DEBUG

    const newRegion = calculateRegionForPoints(validMarkers);

    if (newRegion) {
      try {
        console.log('Nuova regione HomeScreen:', newRegion); // DEBUG
        mapRef.current.animateToRegion(newRegion, 1000);
      } catch (mapError) {
        console.error('Errore aggiornamento mappa HomeScreen:', mapError);
      }
    }
  }, [currentOrder?.currentPosition, currentOrder?.deliveryLocation, currentOrder?.restaurantLocation]);

  // Refresh manuale: aggiorna tutto (anche il menù più vicino e la posizione)
  const manualRefresh = useCallback(async () => {
    setLoading(true);
    setNearestMenu(null);
    setNearestMenuImage(null);
    await AsyncStorage.removeItem('nearestMenu');
    await AsyncStorage.removeItem('nearestMenuImage');
    try {
      // Forza aggiornamento posizione
      await getUserLocation(true);

      const userData = await getSid();
      if (!userData || !userData.sid || !userData.uid) {
        throw new Error('SID o UID non disponibili.');
      }
      const orders = await fetchOrders();
      const onDeliveryOrder = orders.find(order => order.status === 'ON_DELIVERY');
      setCurrentOrder(onDeliveryOrder || null);
      await loadNearestMenu();

      nav.emit({ type: 'refreshUserLocation' });
    } catch (e) {
      console.error('Errore durante il refresh manuale:', e);
      setCurrentOrder(null);
      setNearestMenu(null);
      setNearestMenuImage(null);
      Alert.alert('Errore', 'Errore durante l\'aggiornamento dei dati');
    } finally {
      setLoading(false);
    }
  }, [nav, loadNearestMenu]);

  // Validazione e gestione ordine migliorata
  const handleOrderNow = useCallback(async (mid) => {
    try {
      // Validazione input migliorata
      if (!mid) {
        throw new Error('ID del menu non specificato.');
      }
      
      // Converti string a number se necessario
      const menuId = typeof mid === 'string' ? parseInt(mid, 10) : mid;
      if (isNaN(menuId) || menuId <= 0) {
        throw new Error('ID del menu non valido.');
      }

      const purchaseResult = await purchaseMenu(menuId);

      if (purchaseResult.success) {
        const orderId = purchaseResult.data?.oid;
        if (orderId) {
          Alert.alert('Successo', 'Ordine effettuato con successo!', [
            {
              text: 'OK',
              onPress: () => {
                navigation.navigate('Ordini', {
                  screen: 'DeliveryStatusScreen',
                  params: {
                    oid: orderId,
                    menu: nearestMenu,
                  },
                });
              },
            },
          ]);
        } else {
          throw new Error('ID ordine non ricevuto dal server.');
        }
      } else {
        console.error('Errore durante l\'acquisto:', purchaseResult.message);
        Alert.alert('Errore', purchaseResult.message || 'Impossibile completare l\'ordine.');
      }
    } catch (error) {
      console.error('Errore durante l\'ordine:', error);
      Alert.alert('Errore', error.message || 'Impossibile completare l\'ordine.');
    }
  }, [navigation, nearestMenu]);

  if (loading) {
    return <ActivityIndicator size="large" color="tomato" style={styles.loader} />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Benvenuto!</Text>
      {currentOrder ? (
        currentOrder.status === 'ON_DELIVERY' ? (
          <View style={styles.card}>
            <MapView
              ref={mapRef}
              provider="google"
              style={styles.map}
              initialRegion={{
                latitude: currentOrder.currentPosition?.lat || currentOrder.deliveryLocation?.lat || 41.9028,
                longitude: currentOrder.currentPosition?.lng || currentOrder.deliveryLocation?.lng || 12.4964,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              {/* Marker per la posizione del ristorante (origine) */}
              {currentOrder.restaurantLocation && (
                <Marker
                  coordinate={{
                    latitude: currentOrder.restaurantLocation.lat,
                    longitude: currentOrder.restaurantLocation.lng,
                  }}
                  title="Ristorante"
                  description="Posizione del ristorante"
                  pinColor="green" // Colore verde per il ristorante
                />
              )}
              {/* Marker per la posizione corrente dell'ordine */}
              {currentOrder.currentPosition && (
                <Marker
                  coordinate={{
                    latitude: currentOrder.currentPosition.lat,
                    longitude: currentOrder.currentPosition.lng,
                  }}
                  title="Posizione corrente"
                  description="Posizione attuale dell'ordine"
                  pinColor="blue" // Colore blu per la posizione corrente
                />
              )}
              {/* Marker per la destinazione di consegna */}
              {currentOrder.deliveryLocation && (
                <Marker
                  coordinate={{
                    latitude: currentOrder.deliveryLocation.lat,
                    longitude: currentOrder.deliveryLocation.lng,
                  }}
                  title="Destinazione"
                  description="Posizione di consegna"
                  pinColor="red" // Colore rosso per la destinazione
                />
              )}
            </MapView>
            <Text style={styles.subtitle}>Ordine in consegna:</Text>
            <Text style={styles.details}>Ordine #{currentOrder.oid}</Text>
            <Text style={styles.details}>Menù: {currentOrder.menu?.name || 'N/A'}</Text>
            <Text style={styles.details}>
              Consegna prevista: {formatTimestamp(currentOrder.expectedDeliveryTimestamp)}
            </Text>
            <Text style={styles.details}>
              {calculateTimeRemaining(currentOrder.expectedDeliveryTimestamp)}
            </Text>
            <Text style={styles.details}>Prezzo: €{currentOrder.menu?.price || 'N/A'}</Text>
          </View>
        ) : nearestMenu ? (
          <View style={styles.card}>
            <Image
              source={{ uri: nearestMenuImage || 'https://via.placeholder.com/200' }}
              style={styles.image}
              onError={() => console.error('Errore nel caricamento dell\'immagine del menù più vicino.')}
            />
            <Text style={styles.subtitle}>Menù più vicino:</Text>
            <Text style={styles.details}>Nome: {nearestMenu?.name || 'N/A'}</Text>
            <Text style={styles.details}>Descrizione: {nearestMenu?.shortDescription || 'N/A'}</Text>
            <Text style={styles.details}>Prezzo: €{nearestMenu?.price || 'N/A'}</Text>
            <TouchableOpacity
              style={styles.orderButton}
              onPress={() => handleOrderNow(nearestMenu?.mid)}
            >
              <Text style={styles.orderButtonText}>Ordina ora</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.details}>Nessun dato disponibile.</Text>
        )
      ) : nearestMenu ? (
        <View style={styles.card}>
          <Image
            source={{ uri: nearestMenuImage || 'https://via.placeholder.com/200' }}
            style={styles.image}
            onError={() => console.error('Errore nel caricamento dell\'immagine del menù più vicino.')}
          />
          <Text style={styles.subtitle}>Menù più vicino:</Text>
          <Text style={styles.details}>Nome: {nearestMenu?.name || 'N/A'}</Text>
          <Text style={styles.details}>Descrizione: {nearestMenu?.shortDescription || 'N/A'}</Text>
          <Text style={styles.details}>Prezzo: €{nearestMenu?.price || 'N/A'}</Text>
          <TouchableOpacity
            style={styles.orderButton}
            onPress={() => handleOrderNow(nearestMenu?.mid)}
          >
            <Text style={styles.orderButtonText}>Ordina ora</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.details}>Nessun dato disponibile.</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    borderRadius: 10,
    elevation: 3,
    marginBottom: 20,
    alignItems: 'center',
  },
  map: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginBottom: 15,
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: 10,
    marginBottom: 15,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  details: {
    fontSize: 16,
    marginBottom: 5,
    textAlign: 'center',
  },
  orderButton: {
    backgroundColor: 'tomato',
    borderRadius: 10,
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 5,
  },
  orderButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
