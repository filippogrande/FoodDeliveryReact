import { useState, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { fetchSingleMenu } from './fetchSingleMenu.js';
import { validateMenuId, handleMenuImageCache, getRestaurantFormattedAddress } from './menuUtils.js';

/**
 * Custom hook per gestire il caricamento dei dati del menu
 * @param {string|number} mid - ID del menu
 * @returns {object} - Stato del caricamento e dati del menu
 */
export const useMenuData = (mid) => {
  const [menu, setMenu] = useState(null);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [restaurantAddress, setRestaurantAddress] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [error, setError] = useState(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;
    
    const fetchMenuDetails = async () => {
      try {
        setError(null);
        setLoading(true);
        
        // Valida ID menu
        const validatedMid = validateMenuId(mid);

        // Ottieni i dettagli del menu
        const menuData = await fetchSingleMenu(validatedMid);
        if (!menuData) {
          throw new Error('Impossibile recuperare i dettagli del menu.');
        }
        
        // Validazione robusta dei dati del menu
        if (!menuData.name || menuData.price == null) {
          throw new Error('Dati del menu incompleti.');
        }
        
        if (!isCancelled && isMountedRef.current) {
          setMenu(menuData);
          
          // Carica indirizzo ristorante in parallelo
          const addressPromise = menuData.location 
            ? getRestaurantFormattedAddress(menuData.location)
                .then(address => {
                  if (!isCancelled && isMountedRef.current) {
                    setRestaurantAddress(address);
                  }
                })
                .catch(() => {
                  if (!isCancelled && isMountedRef.current) {
                    setRestaurantAddress('Indirizzo non disponibile');
                  }
                })
            : Promise.resolve();

          // Carica immagine in parallelo
          const imagePromise = handleMenuImageCache(validatedMid, menuData)
            .then(imageUrl => {
              if (!isCancelled && isMountedRef.current) {
                setImage(imageUrl);
                setImageError(false);
              }
            })
            .catch(e => {
              console.warn('Errore caricamento immagine:', e);
              if (!isCancelled && isMountedRef.current) {
                setImageError(true);
              }
            });

          // Attendi entrambe le operazioni
          await Promise.allSettled([addressPromise, imagePromise]);
        }
      } catch (error) {
        console.error('Errore nel recupero dei dettagli del menu:', error);
        if (!isCancelled && isMountedRef.current) {
          setError(error.message || 'Impossibile caricare i dettagli del menu.');
        }
      } finally {
        if (!isCancelled && isMountedRef.current) {
          setLoading(false);
        }
      }
    };

    if (mid) {
      fetchMenuDetails();
    }
    
    return () => {
      isCancelled = true;
    };
  }, [mid]);

  const retryImageLoad = () => {
    if (menu && mid) {
      setImageError(false);
      handleMenuImageCache(validateMenuId(mid), menu)
        .then(imageUrl => {
          if (isMountedRef.current) {
            setImage(imageUrl);
          }
        })
        .catch(() => {
          if (isMountedRef.current) {
            setImageError(true);
          }
        });
    }
  };

  return {
    menu,
    image,
    loading,
    restaurantAddress,
    imageError,
    error,
    retryImageLoad
  };
};
