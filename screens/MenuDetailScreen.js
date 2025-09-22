import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator, Alert, ScrollView, TouchableOpacity } from 'react-native';
import { fetchSingleMenu } from '../utilities/fetchSingleMenu.js';
import { checkProfileComplete } from '../utilities/profileService.js';
import { purchaseMenu } from '../utilities/purchaseService.js';
import { useNavigation } from '@react-navigation/native';
import { getUserFormattedAddress } from '../utilities/userAddress.js';
import { useMenuData } from '../utilities/useMenuData.js';

const MenuDetailScreen = ({ route }) => {
  const navigation = useNavigation();
  const isMountedRef = useRef(true);
  
  // Validazione sicura dei parametri
  if (!route?.params?.mid) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Parametri di navigazione non validi.</Text>
      </View>
    );
  }
  
  const { mid } = route.params;
  
  // Usa il custom hook per gestire i dati del menu
  const { 
    menu, 
    image, 
    loading, 
    restaurantAddress, 
    imageError, 
    error: menuError,
    retryImageLoad 
  } = useMenuData(mid);
  
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [userAddress, setUserAddress] = useState(null);

  // Cleanup per evitare memory leak
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Recupera indirizzo utente - ottimizzato
  useEffect(() => {
    let isCancelled = false;
    
    const fetchUserAddr = async () => {
      try {
        const formattedAddress = await getUserFormattedAddress();
        if (!isCancelled && isMountedRef.current) {
          setUserAddress(formattedAddress);
        }
      } catch (e) {
        if (!isCancelled && isMountedRef.current) {
          setUserAddress(null);
        }
      }
    };
    
    fetchUserAddr();
    
    return () => {
      isCancelled = true;
    };
  }, []);

  // Header memoizzato per performance
  const headerTitle = useMemo(() => ({
    title: menu?.name || 'Dettaglio Menu',
    headerStyle: styles.headerStyle,
    headerTitleAlign: 'center',
    headerTintColor: 'tomato',
    headerTitleStyle: styles.headerTitle,
    headerBackTitleVisible: false,
    headerBackTitle: '',
  }), [menu?.name]);

  // Imposta header - ottimizzato
  useEffect(() => {
    navigation.setOptions(headerTitle);
  }, [navigation, headerTitle]);

  // Handler acquisto - ottimizzato con useCallback
  const handlePurchase = useCallback(async () => {
    if (isPurchasing || !isMountedRef.current) return;
    
    setIsPurchasing(true);

    try {
      // Controlla se il profilo è completo
      const { isComplete, canOrder } = await checkProfileComplete();

      if (!isComplete) {
        Alert.alert('Errore', 'Completa il tuo profilo prima di acquistare un menu.');
        return;
      }

      if (!canOrder) {
        Alert.alert('Errore', 'Non puoi acquistare un nuovo menu mentre un ordine è in consegna.');
        return;
      }

      // Effettua l'acquisto del menu
      const purchaseResult = await purchaseMenu(mid);
      const orderId = purchaseResult?.data?.oid;
      
      if (purchaseResult?.success && orderId) {
        Alert.alert('Successo', 'Menu acquistato con successo!', [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('Ordini', {
                screen: 'DeliveryStatusScreen',
                params: { oid: orderId, menu: menu },
              });
            },
          },
        ]);
      } else {
        throw new Error('Errore durante l\'acquisto del menu. ID ordine non ricevuto.');
      }
    } catch (error) {
      console.error('Errore durante l\'acquisto del menu:', error);
      Alert.alert('Errore', error.message || 'Impossibile completare l\'acquisto.');
    } finally {
      if (isMountedRef.current) {
        setIsPurchasing(false);
      }
    }
  }, [isPurchasing, mid, menu, navigation]);

  // Handler errore immagine - ottimizzato
  const handleImageError = useCallback(() => {
    console.error('Errore nel caricamento dell\'immagine del menu.');
    // Prova a ricaricare l'immagine una volta
    retryImageLoad();
  }, [retryImageLoad]);

  if (loading) {
    return <ActivityIndicator size="large" color="tomato" style={styles.loader} />;
  }

  if (menuError) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{menuError}</Text>
      </View>
    );
  }

  if (!menu) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Errore nel caricamento del menu.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {image ? (
        <Image
          source={{ uri: image.startsWith('data:image') ? image : `data:image/jpeg;base64,${image}` }}
          style={styles.image}
          resizeMode="cover"
          onError={handleImageError}
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.placeholderText}>Immagine non disponibile</Text>
        </View>
      )}
      {/* <Text style={styles.name}>{menu.name}</Text>  // RIMOSSO, ora solo nell'header */}
      <Text style={styles.shortDescription}>{menu.shortDescription || 'Descrizione non disponibile'}</Text>
      <Text style={styles.longDescription}>{menu.longDescription || 'Descrizione dettagliata non disponibile'}</Text>
      <Text style={styles.price}>
        Costo: €{typeof menu.price === 'number' ? menu.price.toFixed(2) : '0.00'}
      </Text>
      <Text style={styles.deliveryTime}>
        Consegna: {menu.deliveryTime || 'N/A'} min
      </Text>
      <Text style={styles.location}>
        {restaurantAddress ? restaurantAddress : 'Caricamento indirizzo...'}
      </Text>
      <TouchableOpacity
        style={[styles.purchaseButton, isPurchasing && styles.purchaseButtonDisabled]} 
        onPress={handlePurchase}
        disabled={isPurchasing} 
      >
        {isPurchasing ? (
          <ActivityIndicator size="small" color="white" />
        ) : (
          <Text style={styles.purchaseButtonText}>Acquista Menù</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Stili header ottimizzati
  headerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'tomato',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'gray',
    textAlign: 'center',
    marginTop: 2,
    maxWidth: 420,
    alignSelf: 'center',
  },
  headerStyle: {
    backgroundColor: '#fff',
    shadowColor: 'transparent',
    elevation: 0,
    borderBottomWidth: 0,
  },
  image: {
    width: '100%',
    aspectRatio: 1, // Mantiene un rapporto di aspetto quadrato
    marginBottom: 20,
    borderRadius: 10,
  },
  imagePlaceholder: {
    width: '100%',
    aspectRatio: 1,
    marginBottom: 20,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  placeholderText: {
    fontSize: 16,
    color: 'gray',
    textAlign: 'center',
  },
  shortDescription: {
    fontSize: 16,
    color: 'gray',
    marginBottom: 10,
  },
  longDescription: {
    fontSize: 16,
    color: 'black',
    marginBottom: 10,
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'green',
    marginBottom: 10,
  },
  deliveryTime: {
    fontSize: 16,
    color: 'tomato',
    marginBottom: 10,
  },
  location: {
    fontSize: 14,
    color: 'gray',
  },
  userAddress: {
    fontSize: 14,
    color: 'gray',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
    marginTop: 20,
  },
  button: {
    marginTop: 20,
  },
  purchaseButton: {
    backgroundColor: 'tomato',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 10, // Bordi arrotondati
    alignItems: 'center',
    marginTop: 20,
  },
  purchaseButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  purchaseButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default MenuDetailScreen;
