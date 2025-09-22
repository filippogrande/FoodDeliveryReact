import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Hook personalizzato per gestire cache con TTL (Time To Live)
 * @param {string} key - Chiave per il cache
 * @param {Function} fetchFunction - Funzione per recuperare i dati
 * @param {number} ttl - Time to live in millisecondi (default: 5 minuti)
 * @param {*} defaultValue - Valore di default
 */
const useCache = (key, fetchFunction, ttl = 5 * 60 * 1000, defaultValue = null) => {
  const [data, setData] = useState(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const isMountedRef = useRef(true);

  // Cleanup
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Genera chiave con TTL per il cache
  const getCacheKey = useCallback((baseKey) => `${baseKey}_cache`, []);
  const getTTLKey = useCallback((baseKey) => `${baseKey}_ttl`, []);

  // Controlla se il cache è ancora valido
  const isCacheValid = useCallback(async (cacheKey, ttlKey) => {
    try {
      const [cachedTTL, cachedData] = await Promise.all([
        AsyncStorage.getItem(ttlKey),
        AsyncStorage.getItem(cacheKey)
      ]);

      if (!cachedTTL || !cachedData) return false;

      const ttlTimestamp = parseInt(cachedTTL, 10);
      const now = Date.now();

      return now < ttlTimestamp;
    } catch (error) {
      console.warn('Errore nella verifica cache:', error);
      return false;
    }
  }, []);

  // Salva nel cache con TTL
  const saveToCache = useCallback(async (cacheKey, ttlKey, dataToCache) => {
    try {
      const ttlTimestamp = Date.now() + ttl;
      await Promise.all([
        AsyncStorage.setItem(cacheKey, JSON.stringify(dataToCache)),
        AsyncStorage.setItem(ttlKey, ttlTimestamp.toString())
      ]);
    } catch (error) {
      console.warn('Errore nel salvataggio cache:', error);
    }
  }, [ttl]);

  // Recupera dal cache
  const getFromCache = useCallback(async (cacheKey) => {
    try {
      const cachedData = await AsyncStorage.getItem(cacheKey);
      return cachedData ? JSON.parse(cachedData) : null;
    } catch (error) {
      console.warn('Errore nel recupero cache:', error);
      return null;
    }
  }, []);

  // Rimuove il cache
  const clearCache = useCallback(async (cacheKey, ttlKey) => {
    try {
      await Promise.all([
        AsyncStorage.removeItem(cacheKey),
        AsyncStorage.removeItem(ttlKey)
      ]);
    } catch (error) {
      console.warn('Errore nella rimozione cache:', error);
    }
  }, []);

  // Carica i dati (dal cache o dalla funzione fetch)
  const loadData = useCallback(async (forceRefresh = false) => {
    if (!isMountedRef.current) return;

    const cacheKey = getCacheKey(key);
    const ttlKey = getTTLKey(key);

    try {
      setError(null);

      // Controlla cache solo se non forziamo il refresh
      if (!forceRefresh && await isCacheValid(cacheKey, ttlKey)) {
        const cachedData = await getFromCache(cacheKey);
        if (cachedData !== null && isMountedRef.current) {
          setData(cachedData);
          setLoading(false);
          return cachedData;
        }
      }

      // Fetch nuovi dati
      setLoading(true);
      const freshData = await fetchFunction();
      
      if (!isMountedRef.current) return;

      if (freshData !== null && freshData !== undefined) {
        setData(freshData);
        await saveToCache(cacheKey, ttlKey, freshData);
      }

      return freshData;
    } catch (err) {
      console.error(`Errore nel caricamento dati per ${key}:`, err);
      if (isMountedRef.current) {
        setError(err.message || 'Errore sconosciuto');
      }
      return null;
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [key, fetchFunction, getCacheKey, getTTLKey, isCacheValid, getFromCache, saveToCache]);

  // Refresh manuale
  const refresh = useCallback(() => {
    return loadData(true);
  }, [loadData]);

  // Invalidate cache
  const invalidate = useCallback(async () => {
    const cacheKey = getCacheKey(key);
    const ttlKey = getTTLKey(key);
    await clearCache(cacheKey, ttlKey);
    setData(defaultValue);
  }, [key, defaultValue, getCacheKey, getTTLKey, clearCache]);

  // Carica dati iniziali
  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    data,
    loading,
    error,
    refresh,
    invalidate,
    loadData
  };
};

export default useCache;
