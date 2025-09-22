import axios from 'axios';

const GOOGLE_API_KEY = 'AIzaSyCy8piB2kgN9bgqun4aMhkp7OXcfJTgeJE'; // Sostituisci con la tua API key

export const getAddressFromCoordinates = async (latitude, longitude) => {
  try {
    console.log('Geocoding per coordinate:', latitude, longitude); // DEBUG
    
    const response = await axios.get(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`
    );
    
    console.log('Risposta geocoding:', response.data); // DEBUG
    
    if (!response.data || !response.data.results || response.data.results.length === 0) {
      throw new Error('Nessun risultato di geocoding trovato');
    }
    
    const address = response.data.results[0];
    if (address) {
      // Estrai il CAP e altre informazioni (se disponibili)
      const postalCode = address.address_components?.find(component =>
        component.types.includes('postal_code')
      )?.long_name;

      return {
        formattedAddress: address.formatted_address,
        postalCode: postalCode,
      };
    } else {
      throw new Error('Indirizzo non trovato');
    }
  } catch (error) {
    console.error('Errore geocoding:', error); // DEBUG
    throw new Error(error.message);
  }
};
