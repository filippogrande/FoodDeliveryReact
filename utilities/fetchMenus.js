import { getUserLocation } from './Location.js';
import { getSid } from './sidService.js';

const API_URL = 'https://develop.ewlab.di.unimi.it/mc/2425/menu';

export const fetchMenus = async () => {
  try {

    // Recupera il SID e UID
    const userData = await getSid();
    if (!userData || !userData.sid) {
      throw new Error('SID non disponibile, accesso non autorizzato');
    }

    // Recupera la posizione
    const { latitude, longitude } = await getUserLocation();

    // Effettua la richiesta GET all'API dei menù
    const url = `${API_URL}?lat=${latitude}&lng=${longitude}&sid=${userData.sid}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });


    // Se la risposta è 401 → SID non valido
    if (response.status === 401) {
      throw new Error('Errore 401: SID non valido, autenticazione fallita');
    }

    if (!response.ok) {
      throw new Error(`Errore nella richiesta: ${response.status}`);
    }

    const data = await response.json();

    return data; // Restituiamo i menù ottenuti
  } catch (error) {
    console.error('Errore nel recupero dei menù:', error);
    return null;
  }
};
