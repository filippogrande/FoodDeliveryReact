import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { fetchDeliveryStatus } from '../utilities/fetchDeliveryStatus.js';
import { fetchSingleMenu } from '../utilities/fetchSingleMenu.js';
import { getAddressFromCoordinates } from '../utilities/Geocode.js'; // Importa la funzione per geocodifica
import { getUserFormattedAddress } from '../utilities/userAddress.js'; // Utility per indirizzo
import { calculateTimeRemaining, formatTimestamp, translateOrderStatus } from '../utilities/deliveryUtils.js';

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

const DeliveryStatusScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { oid, menu } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [deliveryData, setDeliveryData] = useState(null);
  const [restaurantLocation, setRestaurantLocation] = useState(null);
  const [menuLoaded, setMenuLoaded] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(null);
  const [error, setError] = useState(null); // Stato per errori
  const mapRef = useRef(null);

  // Validazione parametri all'inizio
  useEffect(() => {
    if (!oid) {
      setError('ID ordine mancante');
      setLoading(false);
      return;
    }
    if (typeof oid !== 'number' && typeof oid !== 'string') {
      setError('ID ordine non valido');
      setLoading(false);
      return;
    }
  }, [oid]);

  useFocusEffect(
    useCallback(() => {
      // Validazione parametri prima di procedere
      if (!oid) {
        setError('ID ordine mancante');
        setLoading(false);
        return;
      }

      navigation.setOptions({
        title: 'Stato Consegna',
        headerStyle: styles.headerStyle,
        headerTitleAlign: 'center',
        headerTintColor: 'tomato',
        headerTitleStyle: {
          fontSize: 22,
          fontWeight: 'bold',
          color: 'tomato',
          textAlign: 'center',
        },
        headerBackTitleVisible: false,
        headerBackTitle: '',
      });

      let intervalId;
      let isActive = true;

      const loadDeliveryStatus = async () => {
        if (!isActive || !oid) return;
        try {
          setError(null);
          const data = await fetchDeliveryStatus(oid);
          if (!data) {
            throw new Error('Impossibile recuperare lo stato della consegna.');
          }
          

          
          if (!isActive) return;
          setDeliveryData(data);

          // Carica i dettagli del menù solo una volta
          if (!menuLoaded && data.mid) {
            try {
              const menuDetails = await fetchSingleMenu(data.mid);
              if (!isActive) return;
              
              if (menuDetails?.location?.lat && menuDetails?.location?.lng) {
                setRestaurantLocation(menuDetails.location);
              } else {
                console.warn('Posizione del ristorante non valida nei dettagli del menu.');
              }
              setMenuLoaded(true);
            } catch (menuError) {
              console.error('Errore nel caricamento dettagli menu:', menuError);
              if (isActive) setMenuLoaded(true); // Evita loop infiniti
            }
          }

          // Recupera l'indirizzo di consegna se stato consegnato
          if (data.status === 'COMPLETED' && data.deliveryLocation && !deliveryAddress) {
            try {
              const { lat, lng } = data.deliveryLocation;
              if (lat && lng && typeof lat === 'number' && typeof lng === 'number') {
                const addr = await getAddressFromCoordinates(lat, lng);
                if (!isActive) return;
                setDeliveryAddress(addr?.formattedAddress || 'Indirizzo non disponibile');
              } else {
                if (isActive) setDeliveryAddress('Coordinate non valide');
              }
            } catch (e) {
              console.error('Errore geocodifica:', e);
              if (isActive) setDeliveryAddress('Indirizzo non disponibile');
            }
          }

          // Regola la visualizzazione della mappa per includere tutti i punti validi
          if (mapRef.current && data.status === 'ON_DELIVERY') {
            const validMarkers = [];
            
            if (data.deliveryLocation?.lat && data.deliveryLocation?.lng) {
              validMarkers.push({
                latitude: data.deliveryLocation.lat,
                longitude: data.deliveryLocation.lng
              });
            }
            if (restaurantLocation?.lat && restaurantLocation?.lng) {
              validMarkers.push({
                latitude: restaurantLocation.lat,
                longitude: restaurantLocation.lng
              });
            }
            if (data.currentPosition?.lat && data.currentPosition?.lng) {
              validMarkers.push({
                latitude: data.currentPosition.lat,
                longitude: data.currentPosition.lng
              });
            }


            const newRegion = calculateRegionForPoints(validMarkers);

            if (newRegion) {
              try {
                mapRef.current.animateToRegion(newRegion, 1000);
              } catch (mapError) {
                console.error('Errore nella regolazione mappa:', mapError);
              }
            }
          }

        } catch (error) {
          console.error('Errore nel caricamento stato consegna:', error);
          if (isActive) setError(error.message || 'Errore sconosciuto');
        } finally {
          if (isActive) setLoading(false);
        }
      };

      loadDeliveryStatus();
      intervalId = setInterval(loadDeliveryStatus, 5000);

      return () => {
        isActive = false;
        if (intervalId) clearInterval(intervalId);
      };
    }, [navigation, oid, menuLoaded, restaurantLocation, deliveryAddress])
  );

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="tomato" />
        <Text style={styles.details}>Caricamento stato consegna...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!deliveryData) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          Errore nel caricamento dello stato della consegna.
        </Text>
      </View>
    );
  }

  const { deliveryLocation, currentPosition, status, expectedDeliveryTimestamp, deliveryTimestamp } = deliveryData;

  return (
    <View style={styles.container}>
      <Text style={styles.details}>Ordine n. {oid}</Text>
      <Text style={styles.details}>Menù: {menu?.name || 'N/A'}</Text>
      <Text style={styles.details}>Stato: {translateOrderStatus(status)}</Text>
      {status === 'COMPLETED' ? (
        <>
          <Text style={styles.details}>
            Consegna effettuata: {formatTimestamp(deliveryTimestamp)}
          </Text>
          <Text style={styles.details}>
            Luogo di consegna: {deliveryAddress || 'Caricamento indirizzo...'}
          </Text>
        </>
      ) : (
        <>
          <Text style={styles.details}>
            Consegna prevista: {formatTimestamp(expectedDeliveryTimestamp)}
          </Text>
          <Text style={styles.details}>
            {calculateTimeRemaining(expectedDeliveryTimestamp)}
          </Text>
        </>
      )}

      <MapView
        ref={mapRef}
        style={styles.map}
        provider="google"
        initialRegion={{
          latitude: deliveryLocation?.lat || 41.9028,
          longitude: deliveryLocation?.lng || 12.4964,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {/* Punto di consegna */}
        {deliveryLocation?.lat && deliveryLocation?.lng && 
         typeof deliveryLocation.lat === 'number' && 
         typeof deliveryLocation.lng === 'number' && (
          <Marker
            coordinate={{
              latitude: deliveryLocation.lat,
              longitude: deliveryLocation.lng,
            }}
            title="Punto di consegna"
            pinColor="green"
          />
        )}

        {/* Punto di partenza (ristorante) */}
        {status === 'ON_DELIVERY' && 
         restaurantLocation?.lat && restaurantLocation?.lng &&
         typeof restaurantLocation.lat === 'number' && 
         typeof restaurantLocation.lng === 'number' && (
          <Marker
            coordinate={{
              latitude: restaurantLocation.lat,
              longitude: restaurantLocation.lng,
            }}
            title="Punto di partenza (Ristorante)"
            pinColor="blue"
          />
        )}

        {/* Posizione attuale del drone */}
        {status === 'ON_DELIVERY' && 
         currentPosition?.lat && currentPosition?.lng &&
         typeof currentPosition.lat === 'number' && 
         typeof currentPosition.lng === 'number' && (
          <Marker
            coordinate={{
              latitude: currentPosition.lat,
              longitude: currentPosition.lng,
            }}
            title="Posizione attuale del drone"
            pinColor="red"
          />
        )}
      </MapView>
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
    marginBottom: 10,
  },
  details: {
    fontSize: 16,
    marginBottom: 5,
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
    marginTop: 20,
  },
  map: {
    flex: 1,
    marginTop: 20,
    borderRadius: 10,
  },
});

export default DeliveryStatusScreen;
