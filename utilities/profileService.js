import { getSid } from './sidService.js';

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/user';

/**
 * Controlla se il profilo dell'utente è completo e se può effettuare un nuovo ordine.
 * @returns {object} - Un oggetto con `isComplete` e `canOrder`.
 */
export const checkProfileComplete = async () => {
  try {

    // Recupera il SID e UID
    const userData = await getSid();
    if (!userData || !userData.sid || !userData.uid) {
      throw new Error('SID o UID non disponibili, accesso non autorizzato');
    }

    // Effettua la richiesta GET per ottenere i dettagli del profilo
    const url = `${API_URL}/${userData.uid}?sid=${userData.sid}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('Errore nella risposta API profilo:', errorBody);
      throw new Error(`Errore nella richiesta profilo: ${response.status}`);
    }

    const profileData = await response.json();

    // Controlla che i campi richiesti siano presenti
    const isComplete =
      profileData.firstName &&
      profileData.lastName &&
      profileData.cardFullName &&
      profileData.cardNumber &&
      profileData.cardExpireMonth &&
      profileData.cardExpireYear &&
      profileData.cardCVV;

    // Controlla se l'utente ha un ordine in consegna
    const canOrder = profileData.orderStatus !== 'ON_DELIVERY';

    return { isComplete, canOrder };
  } catch (error) {
    console.error('Errore durante il controllo del profilo:', error);
    return { isComplete: false, canOrder: false };
  }
};
