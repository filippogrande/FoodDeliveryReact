import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert, TouchableOpacity, SafeAreaView } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import { getSid } from '../utilities/sidService.js';
import { getUserFormattedAddress } from '../utilities/userAddress.js';
import { getUserLocation } from '../utilities/Location.js';
import { getRestaurantFormattedAddress } from '../utilities/menuUtils.js';

const MenuScreen = () => {
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState(null);
  const [menuAddresses, setMenuAddresses] = useState({});
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const navigation = useNavigation();
  const isMountedRef = useRef(true);

  // Cleanup per evitare memory leak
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

  // Caricamento menu ottimizzato
  useEffect(() => {
    let isCancelled = false;
    
    const fetchMenus = async () => {
      try {
        if (!isCancelled && isMountedRef.current) {
          setLoading(true);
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
          setAddress(formattedAddress);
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
          timeout: 10000, // Timeout di 10 secondi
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
          // Gestione errori migliorata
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
    };

    fetchMenus();

    return () => {
      isCancelled = true;
    };
  }, [validateMenuData]);

  // Caricamento indirizzi ristoranti ottimizzato
  useEffect(() => {
    let isCancelled = false;
    
    const fetchMenuAddresses = async () => {
      if (menus.length === 0 || loadingAddresses) return;
      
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
        console.log('Menu che necessitano indirizzi:', menusNeedingAddress.length); // DEBUG
        
        const addressPromises = menusNeedingAddress.map(async (menu) => {
          try {
            console.log(`Caricamento indirizzo per menu ${menu.mid} con coordinate:`, menu.location); // DEBUG
            const address = await getRestaurantFormattedAddress(menu.location);
            console.log(`Indirizzo caricato per menu ${menu.mid}:`, address); // DEBUG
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
            setMenuAddresses(prev => {
              const updated = { ...prev, ...newAddresses };
              return updated;
            });
          }
        }
      } catch (error) {
        console.error('Errore nel caricamento degli indirizzi:', error);
      } finally {
        if (!isCancelled && isMountedRef.current) {
          setLoadingAddresses(false);
        }
      }
    };

    fetchMenuAddresses();
    
    return () => {
      isCancelled = true;
    };
  }, [menus]);

  // Header memoizzato per performance
  const headerTitle = useMemo(() => ({
    title: 'Menù',
    headerStyle: styles.headerStyle,
    headerTitleAlign: 'center',
    headerTintColor: 'tomato',
    headerTitleStyle: styles.headerTitle,
  }), [address]);

  // Configura header
  useEffect(() => {
    navigation.setOptions(headerTitle);
  }, [navigation, headerTitle]);

  // Render item memoizzato per performance
  const renderMenuItem = useCallback(({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MenuDetail', { mid: item.mid })}
      style={styles.menuCard}
    >
      <Text style={styles.name}>{item?.name || 'Nome non disponibile'}</Text>
      <Text style={styles.description}>{item.shortDescription || 'Descrizione non disponibile'}</Text>
      <Text style={styles.price}>
        Costo: €{typeof item.price === 'number' ? item.price.toFixed(2) : '0.00'}
      </Text>
      <Text style={styles.deliveryTime}>
        Consegna: {item.deliveryTime || 'N/A'} min
      </Text>
      {item.location && (
        <Text style={styles.restaurantAddress}>
          {menuAddresses[item.mid] || 'Caricamento indirizzo...'}
        </Text>
      )}
    </TouchableOpacity>
  ), [navigation, menuAddresses]);

  // Key extractor memoizzato
  const keyExtractor = useCallback((item) => item.mid.toString(), []);

  if (loading) {
    return <ActivityIndicator size="large" color="tomato" style={styles.loader} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {menus.length > 0 ? (
          <FlatList
            data={menus}
            keyExtractor={keyExtractor}
            renderItem={renderMenuItem}
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            windowSize={10}
            initialNumToRender={8}
            getItemLayout={(data, index) => ({
              length: 140,
              offset: 140 * index,
              index,
            })}
          />
        ) : (
          <Text style={styles.emptyText}>Nessun menu disponibile nella tua zona.</Text>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 10,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Stili header ottimizzati
  headerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'tomato',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'gray',
    textAlign: 'center',
    marginTop: 2,
    maxWidth: 420,
    alignSelf: 'center',
  },
  headerStyle: {
    backgroundColor: '#fff',
    shadowColor: 'transparent',
    elevation: 0,
    borderBottomWidth: 0,
  },
  menuCard: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    marginVertical: 8,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  description: {
    fontSize: 14,
    color: 'gray',
    marginBottom: 8,
    lineHeight: 20,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'green',
    marginBottom: 4,
  },
  deliveryTime: {
    fontSize: 14,
    color: 'tomato',
    marginBottom: 4,
  },
  restaurantAddress: {
    fontSize: 13,
    color: 'gray',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
    color: 'gray',
    lineHeight: 24,
  },
});

export default MenuScreen;
