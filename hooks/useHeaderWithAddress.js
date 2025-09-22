import { useEffect, useState, useCallback } from 'react';
import { View, Text } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { getUserFormattedAddress } from '../utilities/userAddress.js';

const useHeaderWithAddress = (screenTitle, additionalHeaderOptions = {}) => {
  const [userAddress, setUserAddress] = useState(null);
  const navigation = useNavigation();

  // Recupera indirizzo utente
  useEffect(() => {
    let isMounted = true;
    
    const fetchUserAddr = async () => {
      try {
        const formattedAddress = await getUserFormattedAddress();
        if (isMounted) setUserAddress(formattedAddress);
      } catch (e) {
        if (isMounted) setUserAddress(null);
      }
    };

    fetchUserAddr();
    // Aggiorna la posizione ogni 5 minuti
    const intervalId = setInterval(fetchUserAddr, 5 * 60 * 1000);
    
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  // Configura header quando la schermata viene focalizzata
  useFocusEffect(
    useCallback(() => {
      navigation.setOptions({
        headerTitle: screenTitle,
        headerTitleAlign: 'center',
        headerTintColor: 'tomato',
        headerTitleStyle: {
          fontSize: 22,
          fontWeight: 'bold',
          color: 'tomato',
          textAlign: 'center',
        },
        headerStyle: {
          backgroundColor: '#fff',
          shadowColor: 'transparent',
          elevation: 0,
          borderBottomWidth: 0,
        },
        ...additionalHeaderOptions,
      });
    }, [navigation, userAddress, screenTitle, additionalHeaderOptions])
  );

  return { userAddress };
};

export default useHeaderWithAddress;
