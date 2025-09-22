import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATION_EXPIRATION = 5 * 60 * 1000; // 5 minuti in millisecondi

export const getUserLocation = async (forceUpdate = false) => {
  try {
    // Controlliamo se c'è una posizione salvata e se è ancora valida
    const savedLatitude = await AsyncStorage.getItem('latitude');
    const savedLongitude = await AsyncStorage.getItem('longitude');
    const savedTimestamp = await AsyncStorage.getItem('locationTimestamp');

    const now = Date.now();

    if (!forceUpdate && savedLatitude && savedLongitude && savedTimestamp) {
      const elapsedTime = now - parseInt(savedTimestamp, 10);
      if (elapsedTime < LOCATION_EXPIRATION) {
        // Se i dati sono ancora validi, restituiamo quelli salvati
        return {
          latitude: parseFloat(savedLatitude),
          longitude: parseFloat(savedLongitude),
        };
      }
    }

    // Se non ci sono dati validi o se è stato richiesto un aggiornamento, otteniamo la posizione
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permessi di geolocalizzazione negati');
    }

    // Forza la richiesta di una posizione aggiornata su Android
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Highest,
      maximumAge: 0, // Non usare cache
      timeout: 10000, // Timeout di 10 secondi
    });
    const { latitude, longitude } = location.coords;

    // Salviamo la nuova posizione con il timestamp
    await AsyncStorage.setItem('latitude', latitude.toString());
    await AsyncStorage.setItem('longitude', longitude.toString());
    await AsyncStorage.setItem('locationTimestamp', now.toString());

    return { latitude, longitude };
  } catch (error) {
    throw new Error(error.message);
  }
};
