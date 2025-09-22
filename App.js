import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';  
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Components
import SplashScreen from './components/SplashScreen.js';
import HeaderRefreshButton from './components/HeaderRefreshButton.js';

// Constants
import { ROUTES, STORAGE_KEYS, COMMON_STYLES } from './config/constants.js';

// Screen imports ottimizzati
import HomeScreen from './screens/HomeScreen.js';
import MenuScreen from './screens/MenuScreen.js';
import MenuDetailScreen from './screens/MenuDetailScreen.js';
import OrdersScreen from './screens/OrdersScreen.js';
import ProfileScreen from './screens/ProfileScreen.js';
import DeliveryStatusScreen from './screens/DeliveryStatusScreen.js';

// Default header options centralizzate
const defaultHeaderOptions = {
  headerStyle: COMMON_STYLES.HEADER,
  headerTitleAlign: 'center',
  headerTintColor: 'tomato',
  headerTitleStyle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'tomato',
  },
  headerBackTitleVisible: false,
  headerBackTitle: '',
  headerRight: () => <HeaderRefreshButton />,
};

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const MenuStack = () => {
  return (
    <Stack.Navigator screenOptions={defaultHeaderOptions}>
      <Stack.Screen 
        name={ROUTES.MENU_LIST}
        component={MenuScreen} 
        options={{ title: 'Menù' }} 
      />
      <Stack.Screen 
        name={ROUTES.MENU_DETAIL}
        component={MenuDetailScreen} 
        options={{ title: 'Dettaglio Menu' }} 
      />
    </Stack.Navigator>
  );
};

const OrdersStack = () => {
  return (
    <Stack.Navigator screenOptions={defaultHeaderOptions}>
      <Stack.Screen 
        name={ROUTES.ORDERS_LIST}
        component={OrdersScreen} 
        options={{ title: 'I tuoi ordini' }} 
      />
      <Stack.Screen 
        name={ROUTES.DELIVERY_STATUS}
        component={DeliveryStatusScreen} 
        options={{ title: 'Stato Consegna' }} 
      />
    </Stack.Navigator>
  );
};

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const isMountedRef = useRef(true);

  // Cleanup per evitare memory leak
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Gestione salvataggio stato navigazione
  const handleStateChange = useCallback(async (state) => {
    if (!state?.routes?.[state.index]?.name) return;
    
    try {
      const route = state.routes[state.index];
      const routeData = {
        name: route.name,
        params: route.params || null,
        timestamp: Date.now()
      };
      
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_SCREEN, JSON.stringify(routeData));
    } catch (error) {
      console.warn('Errore nel salvataggio dello stato di navigazione:', error);
    }
  }, []);

  // Ripristino sicuro della route iniziale
  useEffect(() => {
    let isCancelled = false;
    
    const restoreRoute = async () => {
      try {
        const lastScreenData = await AsyncStorage.getItem(STORAGE_KEYS.LAST_SCREEN);
        
        if (lastScreenData && !isCancelled && isMountedRef.current) {
          const { name, timestamp } = JSON.parse(lastScreenData);
          
          // Verifica che il dato non sia troppo vecchio (es. 24 ore)
          const isRecent = timestamp && (Date.now() - timestamp) < 24 * 60 * 60 * 1000;
          
          if (isRecent && Object.values(ROUTES).includes(name)) {
            setInitialRoute(name);
          }
        }
      } catch (error) {
        console.warn('Errore nel ripristino della route:', error);
      } finally {
        if (!isCancelled && isMountedRef.current) {
          setIsReady(true);
        }
      }
    };

    restoreRoute();
    
    return () => {
      isCancelled = true;
    };
  }, []);

  // Profile screen options memoizzati
  const profileOptions = useMemo(() => ({
    headerShown: true,
    headerTitle: 'Profilo',
  ...defaultHeaderOptions,
  }), []);

  if (!isReady) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer onStateChange={handleStateChange}>
      <Tab.Navigator
        initialRouteName={initialRoute || ROUTES.HOME}
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            
            let iconName = 'help-outline';
            
            switch (route.name) {
              case 'Home': 
                iconName = focused ? 'home' : 'home-outline'; 
                break;
              case 'Menù': 
                iconName = focused ? 'restaurant' : 'restaurant-outline'; 
                break;
              case 'Ordini': 
                iconName = focused ? 'list' : 'list-outline'; 
                break;
              case 'Profilo': 
                iconName = focused ? 'person' : 'person-outline'; 
                break;
            }
            
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: 'tomato',
          tabBarInactiveTintColor: 'gray',
          tabBarStyle: {
            backgroundColor: '#fff',
            borderTopWidth: 1,
            borderTopColor: '#f0f0f0',
          }
        })}
      >
        <Tab.Screen 
          name={ROUTES.HOME} 
          component={HomeScreen} 
        />
        <Tab.Screen
          name={ROUTES.MENU}
          component={MenuStack}
          options={{ headerShown: false }}
        />
        <Tab.Screen 
          name={ROUTES.ORDERS} 
          component={OrdersStack} 
          options={{ headerShown: false }}
        />
        <Tab.Screen 
          name={ROUTES.PROFILE} 
          component={ProfileScreen} 
          options={profileOptions}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}


