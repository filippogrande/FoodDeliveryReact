import { getSid } from './sidService.js';

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/user';

/**
 * Ottiene i dati del profilo dal server.
 * @returns {object|null} - Dati del profilo o null in caso di errore.
 */
export const getProfileServer = async () => {
  try {

    // Recupera il SID e UID
    const userData = await getSid();
    if (!userData || !userData.sid || !userData.uid) {
      throw new Error('SID o UID non disponibili, accesso non autorizzato');
    }

    // Effettua la richiesta GET per ottenere i dati del profilo
    const url = `${API_URL}/${userData.uid}?sid=${userData.sid}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text(); // Leggi il corpo della risposta in caso di errore
      console.error('Errore nella risposta API profilo:', errorBody); // Log del corpo della risposta
      throw new Error(`Errore nella richiesta profilo: ${response.status}`);
    }

    const profileData = await response.json();

    return profileData; // Restituiamo i dati del profilo
  } catch (error) {
    console.error('Errore durante il recupero del profilo:', error);
    return null;
  }
};
