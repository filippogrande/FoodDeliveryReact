import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, Button, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveProfileServer } from '../utilities/saveProfile.js';
import { getProfileServer } from '../utilities/getProfile.js';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import useHeaderWithAddress from '../hooks/useHeaderWithAddress.js';
import { validateProfileData as validateProfile, validateAndSanitizeInput } from '../utilities/validation.js';

const ProfileScreen = () => {
  const [nome, setNome] = useState('');
  const [cognome, setCognome] = useState('');
  const [nomeCarta, setNomeCarta] = useState('');
  const [numeroCarta, setNumeroCarta] = useState('');
  const [meseScadenza, setMeseScadenza] = useState('');
  const [annoScadenza, setAnnoScadenza] = useState('');
  const [cvv, setCvv] = useState('');
  const [ultimoOrdine, setUltimoOrdine] = useState(null);

  const navigation = useNavigation();

  // Usa il custom hook per l'header con indirizzo
  const { userAddress } = useHeaderWithAddress('Profilo');

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const storedData = await AsyncStorage.getItem('profileData');
      if (storedData) {
        const data = JSON.parse(storedData);

        // Mappa i dati recuperati ai campi della schermata
        setNome(data.firstName || '');
        setCognome(data.lastName || '');
        setNomeCarta(data.cardFullName || '');
        setNumeroCarta(data.cardNumber || '');
        setMeseScadenza(data.cardExpireMonth ? data.cardExpireMonth.toString() : '');
        setAnnoScadenza(data.cardExpireYear ? data.cardExpireYear.toString() : '');
        setCvv(data.cardCVV || '');
      } else {
        const serverData = await getProfileServer();
        if (serverData) {

          // Mappa i dati recuperati dal server
          setNome(serverData.firstName || '');
          setCognome(serverData.lastName || '');
          setNomeCarta(serverData.cardFullName || '');
          setNumeroCarta(serverData.cardNumber || '');
          setMeseScadenza(serverData.cardExpireMonth ? serverData.cardExpireMonth.toString() : '');
          setAnnoScadenza(serverData.cardExpireYear ? serverData.cardExpireYear.toString() : '');
          setCvv(serverData.cardCVV || '');

          // Salva i dati recuperati dal server nel local storage
          await AsyncStorage.setItem('profileData', JSON.stringify(serverData));
        }
      }

      const storedOrder = await AsyncStorage.getItem('ultimoOrdine');
      if (storedOrder) {
        const orderData = JSON.parse(storedOrder);
        setUltimoOrdine(orderData);
      } else {
      }
    } catch (error) {
      console.error('ProfileScreen: Errore nel caricamento dei dati:', error);
    }
  };

  const validateProfileData = () => {
    const profileData = {
      nome: nome.trim(),
      cognome: cognome.trim(), 
      nomeCarta: nomeCarta.trim(),
      numeroCarta: numeroCarta.trim(),
      meseScadenza: meseScadenza.trim(),
      annoScadenza: annoScadenza.trim(),
      cvv: cvv.trim()
    };

    const validation = validateProfile(profileData);
    
    if (!validation.isValid) {
      Alert.alert('Errore di Validazione', validation.errors.join('\n'));
      return false;
    }

    return true;
  };

  const saveProfileData = useCallback(async () => {
    if (!validateProfileData()) {
      return;
    }
    
    try {
      // Sanitizza i dati prima del salvataggio
      const sanitizedData = {
        nome: validateAndSanitizeInput(nome),
        cognome: validateAndSanitizeInput(cognome),
        nomeCarta: validateAndSanitizeInput(nomeCarta),
        numeroCarta: numeroCarta.trim(),
        meseScadenza: meseScadenza.trim(),
        annoScadenza: annoScadenza.trim(),
        cvv: cvv.trim(),
      };

      // Salva i dati lato server
      const success = await saveProfileServer(sanitizedData);
      if (!success) {
        console.error('Errore durante il salvataggio lato server.');
        Alert.alert('Errore', 'Errore durante il salvataggio lato server.');
        return;
      }

      const updatedProfile = await getProfileServer();
      if (updatedProfile) {
        await AsyncStorage.setItem('profileData', JSON.stringify(updatedProfile));
        Alert.alert('Successo', 'Dati salvati e confermati con successo!');
      } else {
        console.error('Errore durante la conferma del salvataggio.');
        Alert.alert('Errore', 'Errore durante la conferma del salvataggio.');
      }
    } catch (error) {
      console.error('Errore nel salvataggio:', error);
      Alert.alert('Errore', 'Errore durante il salvataggio dei dati.');
    }
  }, [nome, cognome, nomeCarta, numeroCarta, meseScadenza, annoScadenza, cvv]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
    <ScrollView contentContainerStyle={styles.container}>
      <TextInput style={styles.input} placeholder="Nome" value={nome} onChangeText={setNome} />
      <TextInput style={styles.input} placeholder="Cognome" value={cognome} onChangeText={setCognome} />
      <TextInput style={styles.input} placeholder="Nome sulla carta" value={nomeCarta} onChangeText={setNomeCarta} />
      <TextInput style={styles.input} placeholder="Numero carta" keyboardType="numeric" maxLength={16} value={numeroCarta} onChangeText={setNumeroCarta} />
      <View style={styles.row}>
        <TextInput style={[styles.input, styles.smallInput]} placeholder="MM" keyboardType="numeric" maxLength={2} value={meseScadenza} onChangeText={setMeseScadenza} />
        <TextInput style={[styles.input, styles.largeInput]} placeholder="AAAA" keyboardType="numeric" maxLength={4} value={annoScadenza} onChangeText={setAnnoScadenza} />
      </View>
      <TextInput style={styles.input} placeholder="CVV" keyboardType="numeric" maxLength={3} value={cvv} onChangeText={setCvv} />
      <TouchableOpacity style={styles.saveButton} onPress={saveProfileData}>
        <Text style={styles.saveButtonText}>Salva</Text>
      </TouchableOpacity>
      {ultimoOrdine && (
        <View style={styles.orderContainer}>
          <Text style={styles.subtitle}>Ultimo ordine</Text>
          <Text>{ultimoOrdine.descrizione}</Text>
        </View>
      )}
    </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 10,
    borderRadius: 5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  smallInput: {
    width: '30%',
  },
  largeInput: {
    width: '65%',
  },
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  orderContainer: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#f8f8f8',
    borderRadius: 5,
  },
  saveButton: {
    backgroundColor: 'tomato',
    borderRadius: 5,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;