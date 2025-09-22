import { getSid } from './sidService.js';

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/order';

/**
 * Ottiene lo stato della consegna per un ordine specifico.
 * @param {number} oid - ID dell'ordine.
 * @returns {object|null} - Dati dello stato della consegna o null in caso di errore.
 */
export const fetchDeliveryStatus = async (oid) => {
  try {

    // Recupera il SID
    const userData = await getSid();
    if (!userData || !userData.sid) {
      throw new Error('SID non disponibile, accesso non autorizzato');
    }

    // Effettua la richiesta GET per ottenere lo stato della consegna
    const url = `${API_URL}/${oid}?sid=${userData.sid}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text(); // Leggi il corpo della risposta in caso di errore
      console.error('Errore nella risposta API stato consegna:', errorBody); // Log del corpo della risposta
      throw new Error(`Errore nella richiesta stato consegna: ${response.status}`);
    }

    const deliveryData = await response.json();

    return deliveryData; // Restituiamo i dati dello stato della consegna
  } catch (error) {
    console.error('Errore durante il recupero dello stato della consegna:', error);
    return null;
  }
};
