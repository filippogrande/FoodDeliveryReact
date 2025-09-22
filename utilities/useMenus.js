import { useState, useEffect, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import axios from 'axios';
import { getSid } from './sidService.js';
import { getUserFormattedAddress } from './userAddress.js';
import { getUserLocation } from './Location.js';
import { getRestaurantFormattedAddress } from './menuUtils.js';

/**
 * Custom hook per gestire il caricamento dei menu
 * @returns {object} - Stato del caricamento e dati dei menu
 */
export const useMenus = () => {
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userAddress, setUserAddress] = useState(null);
  const [menuAddresses, setMenuAddresses] = useState({});
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [error, setError] = useState(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Validazione dati menu
  const validateMenuData = useCallback((menuData) => {
    if (!Array.isArray(menuData)) return [];
    
    return menuData.filter(menu => 
      menu && 
      menu.mid && 
      menu.name && 
      typeof menu.price === 'number' &&
      menu.deliveryTime
    );
  }, []);

  // Caricamento menu
  const fetchMenus = useCallback(async () => {
    let isCancelled = false;
    
    try {
      if (!isCancelled && isMountedRef.current) {
        setLoading(true);
        setError(null);
      }

      // Carica indirizzo utente e SID in parallelo
      const [formattedAddress, { sid }] = await Promise.allSettled([
        getUserFormattedAddress().catch(() => null),
        getSid()
      ]).then(results => [
        results[0].status === 'fulfilled' ? results[0].value : null,
        results[1].status === 'fulfilled' ? results[1].value : { sid: null }
      ]);

      if (!isCancelled && isMountedRef.current) {
        setUserAddress(formattedAddress);
      }

      if (!sid) {
        throw new Error('SID non trovato. Riprova.');
      }

      // Ottieni le coordinate dell'utente
      const coords = await getUserLocation();

      // Chiamata API per ottenere i menu
      const response = await axios.get('https://develop.ewlab.di.unimi.it/mc/2425/menu', {
        params: {
          lat: coords.latitude,
          lng: coords.longitude,
          sid: sid,
        },
        timeout: 10000,
      });

      if (response.status === 200) {
        const validMenus = validateMenuData(response.data);
        if (!isCancelled && isMountedRef.current) {
          setMenus(validMenus);
        }
      } else {
        throw new Error(`Errore server: stato ${response.status}`);
      }
    } catch (error) {
      console.error('Errore nel recupero dei menù:', error);

      if (!isCancelled && isMountedRef.current) {
        setError(error);
        
        // Gestione errori per Alert
        if (axios.isAxiosError(error)) {
          if (error.code === 'ECONNABORTED') {
            Alert.alert('Errore', 'Timeout della richiesta. Controlla la connessione.');
          } else if (error.response) {
            const status = error.response.status;
            if (status === 401) {
              Alert.alert('Errore', 'Sessione non valida. Prova a riavviare l\'app.');
            } else if (status >= 500) {
              Alert.alert('Errore', 'Errore del server. Riprova più tardi.');
            } else {
              Alert.alert('Errore', `Errore server (${status}). Riprova più tardi.`);
            }
          } else if (error.request) {
            Alert.alert('Errore', 'Impossibile connettersi al server. Controlla la rete.');
          } else {
            Alert.alert('Errore', `Errore nella richiesta: ${error.message}`);
          }
        } else {
          Alert.alert('Errore', error.message || 'Si è verificato un errore imprevisto.');
        }
      }
    } finally {
      if (!isCancelled && isMountedRef.current) {
        setLoading(false);
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [validateMenuData]);

  // Caricamento indirizzi ristoranti
  const fetchMenuAddresses = useCallback(async () => {
    if (menus.length === 0 || loadingAddresses) return;
    
    let isCancelled = false;
    setLoadingAddresses(true);
    
    try {
      // Filtra menu che hanno location e non hanno già un indirizzo
      const menusNeedingAddress = menus.filter(menu => 
        menu.location?.lat && 
        menu.location?.lng && 
        !menuAddresses[menu.mid]
      );

      if (menusNeedingAddress.length === 0) {
        setLoadingAddresses(false);
        return;
      }

      // Carica tutti gli indirizzi in parallelo
      const addressPromises = menusNeedingAddress.map(async (menu) => {
        try {
          const address = await getRestaurantFormattedAddress(menu.location);
          return { mid: menu.mid, address };
        } catch (e) {
          console.warn(`Errore caricamento indirizzo per menu ${menu.mid}:`, e);
          return { mid: menu.mid, address: 'Indirizzo non disponibile' };
        }
      });

      const addressResults = await Promise.allSettled(addressPromises);
      
      if (!isCancelled && isMountedRef.current) {
        const newAddresses = {};
        addressResults.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            const { mid, address } = result.value;
            newAddresses[mid] = address;
          } else {
            const mid = menusNeedingAddress[index].mid;
            newAddresses[mid] = 'Indirizzo non disponibile';
          }
        });

        if (Object.keys(newAddresses).length > 0) {
          setMenuAddresses(prev => ({ ...prev, ...newAddresses }));
        }
      }
    } catch (error) {
      console.error('Errore nel caricamento degli indirizzi:', error);
    } finally {
      if (!isCancelled && isMountedRef.current) {
        setLoadingAddresses(false);
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [menus, menuAddresses, loadingAddresses]);

  // Auto-caricamento all'inizializzazione
  useEffect(() => {
    fetchMenus();
  }, [fetchMenus]);

  // Auto-caricamento indirizzi quando cambiano i menu
  useEffect(() => {
    fetchMenuAddresses();
  }, [fetchMenuAddresses]);

  // Refresh function per ricaricamento manuale
  const refreshMenus = useCallback(() => {
    setMenus([]);
    setMenuAddresses({});
    setError(null);
    fetchMenus();
  }, [fetchMenus]);

  return {
    menus,
    loading,
    userAddress,
    menuAddresses,
    loadingAddresses,
    error,
    refreshMenus,
    retryAddresses: fetchMenuAddresses
  };
};
