import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAddressFromCoordinates } from './Geocode.js';

/**
 * Utility per ottenere l'indirizzo formattato di un ristorante
 * @param {object} location - Oggetto con lat e lng del ristorante
 * @returns {Promise<string>} - Indirizzo formattato
 */
export const getRestaurantFormattedAddress = async (location) => {
  if (!location || !location.lat || !location.lng) {
    throw new Error('Coordinate ristorante non valide');
  }
  
  try {
    const addr = await getAddressFromCoordinates(location.lat, location.lng);
    return addr.formattedAddress;
  } catch (error) {
    console.warn('Errore nel recupero indirizzo ristorante:', error);
    return 'Indirizzo non disponibile';
  }
};

/**
 * Utility per validare i parametri del menu
 * @param {any} mid - ID del menu da validare
 * @returns {number} - ID del menu validato
 * @throws {Error} - Se l'ID non è valido
 */
export const validateMenuId = (mid) => {
  if (!mid) {
    throw new Error('ID del menu non specificato');
  }
  
  const menuId = typeof mid === 'string' ? parseInt(mid, 10) : mid;
  
  if (isNaN(menuId) || menuId <= 0) {
    throw new Error('ID del menu non valido');
  }
  
  return menuId;
};

/**
 * Utility per gestire la cache delle immagini del menu
 * @param {number} mid - ID del menu
 * @param {object} menuData - Dati del menu
 * @returns {Promise<string|null>} - URL dell'immagine o null
 */
export const handleMenuImageCache = async (mid, menuData) => {
  try {
    const imageKey = `menuImage_${mid}`;
    const versionKey = `menuImageVersion_${mid}`;
    
    const savedVersion = await AsyncStorage.getItem(versionKey);
    const currentVersion = String(menuData.imageVersion || 'v1');
    
    if (savedVersion !== currentVersion) {
      // Scarica nuova immagine
      const { fetchMenuImage } = await import('./fetchMenuImage.js');
      const imageResponse = await fetchMenuImage(mid);
      
      if (imageResponse) {
        await AsyncStorage.setItem(imageKey, imageResponse);
        await AsyncStorage.setItem(versionKey, currentVersion);
        return imageResponse;
      }
      return null;
    } else {
      // Usa immagine cached
      return await AsyncStorage.getItem(imageKey);
    }
  } catch (error) {
    console.error('Errore nella gestione cache immagine:', error);
    return null;
  }
};
