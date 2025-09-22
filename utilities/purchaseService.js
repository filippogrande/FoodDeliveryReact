import { getSid } from './sidService.js';
import { getUserLocation } from './Location.js'; // Importa la funzione per ottenere lat e lng

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/menu';

/**
 * Effettua l'acquisto di un menu.
 * @param {number} mid - ID del menu da acquistare.
 * @returns {object} - Risultato dell'acquisto.
 */
export const purchaseMenu = async (mid, useCache = false) => {
  try {

    // Controlla che il mid sia valido
    if (!mid || typeof mid !== 'number') {
      throw new Error('ID del menu non valido.');
    }

    // Recupera il SID
    const userData = await getSid();

    if (!userData || !userData.sid) {
      throw new Error('SID non disponibile, accesso non autorizzato');
    }

    // Recupera la posizione dell'utente (usa la cache se useCache=true)
    const { latitude, longitude } = await getUserLocation(!useCache);

    if (!latitude || !longitude) {
      throw new Error('Latitudine e longitudine non disponibili.');
    }

    // Effettua la richiesta POST per acquistare il menu
    const url = `${API_URL}/${mid}/buy`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
      },
      body: JSON.stringify({
        sid: userData.sid,
        deliveryLocation: {
          lat: latitude,
          lng: longitude,
        },
      }),
    });


    if (response.status === 409) {
      console.error('Errore 409: Esiste già un ordine in arrivo.');
      throw new Error('Esiste già un ordine in arrivo. Attendi la consegna prima di effettuare un nuovo ordine.');
    }

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('Errore nella risposta API acquisto:', errorBody);
      throw new Error(`Errore durante l'acquisto: ${response.status}`);
    }

    const result = await response.json();

    // Restituiamo il risultato direttamente senza generare errori
    return { success: true, data: result };
  } catch (error) {
    console.error('Errore durante l\'acquisto del menu:', error);
    return { success: false, message: error.message };
  }
};
