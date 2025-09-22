import { getSid } from './sidService.js';
import { getUserLocation } from './Location.js'; // Corretto: "Location.js" con la L maiuscola

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/menu';

/**
 * Funzione per ottenere i dettagli di un singolo menu dato il suo mid.
 * @param {number} mid - ID del menu.
 * @returns {object|null} - Dati del menu o null in caso di errore.
 */
export const fetchSingleMenu = async (mid) => {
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

    // Recupera la posizione dell'utente
    const { latitude, longitude } = await getUserLocation();

    if (!latitude || !longitude) {
      throw new Error('Latitudine e longitudine non disponibili.');
    }

    // Effettua la richiesta GET per i dettagli del menu
    const url = `${API_URL}/${mid}?sid=${userData.sid}&lat=${latitude}&lng=${longitude}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });


    if (!response.ok) {
      const errorBody = await response.text(); // Leggi il corpo della risposta in caso di errore
      console.error('Errore nella risposta API:', errorBody); // Log del corpo della risposta
      throw new Error(`Errore nella richiesta dettagli menu: ${response.status}`);
    }

    const menuData = await response.json();

    return menuData; // Restituiamo i dettagli del menu
  } catch (error) {
    console.error('Errore nel recupero dei dettagli del menu:', error);
    return null;
  }
};
