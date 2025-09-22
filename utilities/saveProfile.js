import { getSid } from './sidService.js';

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/user';

/**
 * Salva i dati del profilo lato server.
 * @param {object} profileData - Dati del profilo da salvare.
 * @returns {boolean} - True se il salvataggio ha avuto successo, false altrimenti.
 */
export const saveProfileServer = async (profileData) => {
  try {

    // Recupera il SID e UID
    const userData = await getSid();
    if (!userData || !userData.sid || !userData.uid) {
      throw new Error('SID o UID non disponibili, accesso non autorizzato');
    }

    // Prepara il corpo della richiesta
    const requestBody = {
      firstName: profileData.nome,
      lastName: profileData.cognome,
      cardFullName: profileData.nomeCarta,
      cardNumber: profileData.numeroCarta,
      cardExpireMonth: parseInt(profileData.meseScadenza, 10),
      cardExpireYear: parseInt(profileData.annoScadenza, 10),
      cardCVV: profileData.cvv,
      sid: userData.sid,
    };

    // Effettua la richiesta PUT per salvare i dati del profilo
    const url = `${API_URL}/${userData.uid}`;

    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorBody = await response.text(); // Leggi il corpo della risposta in caso di errore
      console.error('Errore nella risposta API salvataggio profilo:', errorBody); // Log del corpo della risposta
      throw new Error(`Errore nella richiesta salvataggio profilo: ${response.status}`);
    }

    return true;
  } catch (error) {
    console.error('Errore durante il salvataggio del profilo lato server:', error);
    return false;
  }
};
