import { getSid } from './sidService.js';

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/menu';

/**
 * Funzione per ottenere l'immagine di un menu dato il suo mid.
 * @param {number} mid - ID del menu.
 * @returns {string|null} - URL dell'immagine o null in caso di errore.
 */
export const fetchMenuImage = async (mid) => {
  try {

    // Recupera il SID
    const userData = await getSid();
    if (!userData || !userData.sid) {
      throw new Error('SID non disponibile, accesso non autorizzato');
    }

    // Effettua la richiesta GET per l'immagine del menu
    const url = `${API_URL}/${mid}/image?sid=${encodeURIComponent(userData.sid)}`

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Errore nella richiesta immagine: ${response.status}`);
    }

    const responseJson = await response.json(); // L'API restituisce un oggetto JSON

    // Controlla se la risposta contiene la proprietà "base64"
    if (responseJson?.base64) {
      return `data:image/jpeg;base64,${responseJson.base64.trim()}`; // Aggiungi il prefisso e restituisci
    }

    throw new Error('La risposta del server non contiene un\'immagine valida.');
  } catch (error) {
    console.error('Errore nel recupero dell\'immagine del menu:', error);
    return null;
  }
};
