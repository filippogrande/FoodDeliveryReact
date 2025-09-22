// utilities/sidService.js
import AsyncStorage from '@react-native-async-storage/async-storage';

// Funzione per recuperare SID e UID
export const getSid = async () => {
  try {
    // Controlla se SID e UID sono già salvati in AsyncStorage
    const userData = await AsyncStorage.getItem('user_data');
    
    if (userData) {
      // Se i dati sono presenti, restituiscili
      const parsedData = JSON.parse(userData);
      return parsedData;  // Restituisce sia SID che UID
    } else {
      // Se non sono presenti, fai una richiesta al server per ottenerli
      const response = await fetch('https://develop.ewlab.di.unimi.it/mc/2425/user', {
        method: 'POST',
        headers: {
          'accept': 'application/json',
        },
        body: JSON.stringify({}),  // Invia il corpo della richiesta vuoto
      });

      if (response.ok) {
        const data = await response.json(); // Analizza la risposta JSON
        const { sid, uid } = data;

        // Salva SID e UID in AsyncStorage
        const userDataToSave = JSON.stringify({ sid, uid });
        await AsyncStorage.setItem('user_data', userDataToSave);

        return { sid, uid };  // Restituisci SID e UID
      } else {
        console.error('Errore nella richiesta al server per SID e UID');
        return null;  // Se la richiesta fallisce, restituisci null
      }
    }
  } catch (error) {
    console.error('Errore nel recupero del SID e UID:', error);
    return null;  // Se c'è un errore, restituisci null
  }
};
