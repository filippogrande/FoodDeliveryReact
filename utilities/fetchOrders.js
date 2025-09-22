import { getSid } from './sidService.js';
import { getProfileServer } from './getProfile.js';
import { fetchSingleMenu } from './fetchSingleMenu.js'; // Importa la funzione per ottenere i dettagli del menu

const API_URL_ORDER = 'https://develop.ewlab.di.unimi.it/mc/2425/order';
const API_URL_ORDERS = 'https://develop.ewlab.di.unimi.it/mc/2425/user/Febbraio2';

/**
 * Recupera i dettagli di un ordine specifico.
 * @param {number} oid - ID dell'ordine.
 * @returns {object} - Dettagli dell'ordine.
 */
export const fetchOrderDetails = async (oid) => {
  try {

    // Recupera il SID
    const userData = await getSid();
    if (!userData || !userData.sid) {
      throw new Error('SID non disponibile, accesso non autorizzato');
    }

    // Effettua la richiesta GET per i dettagli dell'ordine
    const url = `${API_URL_ORDER}/${oid}?sid=${userData.sid}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text(); // Leggi il corpo della risposta in caso di errore
      console.error('Errore nella risposta API dettagli ordine:', errorBody); // Log del corpo della risposta
      throw new Error(`Errore nella richiesta dettagli ordine: ${response.status}`);
    }

    const orderData = await response.json();

    // Restituiamo i dettagli dell'ordine
    return orderData;
  } catch (error) {
    console.error('Errore nel recupero dei dettagli dell\'ordine:', error);
    throw error;
  }
};

/**
 * Recupera la lista di tutti gli ordini completati.
 * @returns {array} - Lista degli ordini (può essere vuota).
 */
export const fetchOrders = async () => {
  try {

    // Recupera il SID e UID
    const userData = await getSid();
    if (!userData || !userData.sid || !userData.uid) {
      throw new Error('SID o UID non disponibili, accesso non autorizzato');
    }

    // Effettua la richiesta GET per gli ordini completati
    const url = `${API_URL_ORDERS}/${userData.uid}/completedOrders?sid=${userData.sid}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'accept': 'application/json',
      },
    });


    if (!response.ok) {
      const errorBody = await response.text(); // Leggi il corpo della risposta in caso di errore
      console.error('Errore nella risposta API ordini completati:', errorBody); // Log del corpo della risposta
      throw new Error(`Errore nella richiesta ordini completati: ${response.status}`);
    }

    const ordersData = await response.json();

    // Controlla se il formato dei dati è corretto
    if (!Array.isArray(ordersData)) {
      console.error('Formato dei dati non valido:', ordersData);
      throw new Error('Formato dei dati non valido ricevuto dal server.');
    }


    // Recupera il profilo per controllare il valore di "lastOid" e l'ordine "ON_DELIVERY"
    const profileData = await getProfileServer();
    if (profileData) {

      // Controlla se "lastOid" è già presente negli ordini completati
      if (profileData.lastOid) {
        const isLastOidInOrders = ordersData.some(order => order.oid === profileData.lastOid);
        if (!isLastOidInOrders) {
          const lastOrderDetails = await fetchOrderDetails(profileData.lastOid);
          if (lastOrderDetails) {
            ordersData.push(lastOrderDetails); // Aggiungi l'ordine alla lista
          }
        } else {
        }
      }

      // Controlla se esiste un ordine "ON_DELIVERY"
      if (profileData.orderStatus === 'ON_DELIVERY' && profileData.lastOid) {
        const isOnDeliveryInOrders = ordersData.some(order => order.oid === profileData.lastOid);
        if (!isOnDeliveryInOrders) {
          const onDeliveryOrderDetails = await fetchOrderDetails(profileData.lastOid);
          if (onDeliveryOrderDetails) {
            ordersData.push(onDeliveryOrderDetails); // Aggiungi l'ordine "ON_DELIVERY" alla lista
          }
        }
      }
    } else {
    }

    // Arricchisci ogni ordine con i dettagli del menu
    const enrichedOrders = await Promise.all(
      ordersData.map(async (order) => {
        if (order.mid) {
          const menuDetails = await fetchSingleMenu(order.mid);
          return { ...order, menu: menuDetails }; // Aggiungi i dettagli del menu all'ordine
        }
        return order;
      })
    );


    // Restituiamo l'array degli ordini arricchiti
    return enrichedOrders;
  } catch (error) {
    console.error('Errore nel recupero degli ordini completati:', error);
    throw error;
  }
};
