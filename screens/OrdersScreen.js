import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert, TouchableOpacity, RefreshControl } from 'react-native';
import { fetchOrders } from '../utilities/fetchOrders.js';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { formatOrderDate, getOrderStatusText, isOrderActive, getOrderPriority } from '../utilities/deliveryUtils.js';

const OrdersScreen = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const navigation = useNavigation();
  const isMountedRef = useRef(true);
  const loadingRef = useRef(false);

  // Cleanup per evitare memory leak
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Validazione dati ordini
  const validateOrdersData = useCallback((ordersData) => {
    if (!Array.isArray(ordersData)) return [];
    
    return ordersData.filter(order => 
      order && 
      order.oid && 
      order.creationTimestamp
    );
  }, []);

  // Caricamento ordini ottimizzato
  const loadOrders = useCallback(async (isRefresh = false) => {
    if (loadingRef.current) return; // Previeni chiamate multiple
    
    loadingRef.current = true;
    
    try {
      if (isRefresh) {
        if (isMountedRef.current) setRefreshing(true);
      } else {
        if (isMountedRef.current) setLoading(true);
      }
      
      if (isMountedRef.current) setError(null);

      const ordersData = await fetchOrders();
      const validOrders = validateOrdersData(ordersData);
      
      // Ordina gli ordini: prima quelli attivi (in consegna), poi per priorità, poi per data
      const sortedOrders = validOrders.sort((a, b) => {
        const aIsActive = isOrderActive(a.status);
        const bIsActive = isOrderActive(b.status);
        
        // Prima gli ordini attivi
        if (aIsActive && !bIsActive) return -1;
        if (!aIsActive && bIsActive) return 1;
        
        // Se entrambi attivi o entrambi inattivi, ordina per priorità
        const aPriority = getOrderPriority(a.status);
        const bPriority = getOrderPriority(b.status);
        
        if (aPriority !== bPriority) {
          return aPriority - bPriority;
        }
        
        // Se stessa priorità, ordina per data (più recenti prima)
        return new Date(b.creationTimestamp) - new Date(a.creationTimestamp);
      });
      
      if (isMountedRef.current) {
        setOrders(sortedOrders);
      }
    } catch (error) {
      console.error('Errore nel caricamento degli ordini:', error);
      
      if (isMountedRef.current) {
        setError(error);
        
        // Gestione errori migliorata
        if (error.message?.includes('401') || error.message?.includes('autorizzato')) {
          Alert.alert('Errore', 'Sessione scaduta. Riavvia l\'app.');
        } else if (error.message?.includes('404')) {
          Alert.alert('Info', 'Nessun ordine trovato.');
        } else if (error.message?.includes('500')) {
          Alert.alert('Errore', 'Errore del server. Riprova più tardi.');
        } else {
          Alert.alert('Errore', error.message || 'Impossibile caricare gli ordini.');
        }
      }
    } finally {
      loadingRef.current = false;
      
      if (isMountedRef.current) {
        if (isRefresh) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, [validateOrdersData]);

  // Handler refresh per pull-to-refresh
  const handleRefresh = useCallback(() => {
    loadOrders(true);
  }, [loadOrders]);

  // Header memoizzato per performance  
  const headerOptions = useMemo(() => ({
    title: 'I miei ordini',
    headerStyle: styles.headerStyle,
    headerTitleAlign: 'center',
    headerTintColor: 'tomato',
    headerTitleStyle: styles.headerTitle,
    headerRight: () => (
      <TouchableOpacity 
        onPress={() => loadOrders(false)} 
        style={styles.refreshButton}
        disabled={loading || refreshing}
      >
        <Ionicons 
          name="refresh" 
          size={24} 
          color={loading || refreshing ? "#ccc" : "tomato"} 
        />
      </TouchableOpacity>
    ),
  }), [loadOrders, loading, refreshing]);

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions(headerOptions);
    }, [navigation, headerOptions])
  );

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Render item memoizzato per performance
  const renderOrderItem = useCallback(({ item }) => (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate('DeliveryStatusScreen', {
          oid: item.oid,
          menu: item.menu,
        })
      }
      style={styles.orderCard}
    >
      <View style={styles.orderHeader}>
        <Text style={styles.orderNumber}>Ordine #{item.oid}</Text>
        <Text style={[styles.status, getStatusStyle(item.status)]}>
          {getOrderStatusText(item.status)}
        </Text>
      </View>
      <Text style={styles.menuName}>
        {item.menu?.name || 'Menu non disponibile'}
      </Text>
      <Text style={styles.orderDate}>
        {formatOrderDate(item.creationTimestamp)}
      </Text>
      {item.menu?.price && (
        <Text style={styles.price}>
          €{typeof item.menu.price === 'number' ? item.menu.price.toFixed(2) : '0.00'}
        </Text>
      )}
    </TouchableOpacity>
  ), [navigation]);

  // Key extractor memoizzato
  const keyExtractor = useCallback((item) => item.oid.toString(), []);

  // Helper per styling del status
  const getStatusStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
      case 'DELIVERED':
        return styles.statusCompleted;
      case 'ON_DELIVERY':
      case 'DELIVERING':
        return styles.statusDelivering;
      case 'PREPARING':
        return styles.statusPreparing;
      case 'CANCELLED':
        return styles.statusCancelled;
      default:
        return styles.statusDefault;
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" color="tomato" style={styles.loader} />;
  }

  if (error && orders.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Errore nel caricamento degli ordini</Text>
        <TouchableOpacity onPress={() => loadOrders(false)} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Riprova</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={styles.container}>
        <Ionicons name="receipt-outline" size={64} color="#ccc" style={styles.emptyIcon} />
        <Text style={styles.emptyText}>Non ci sono ordini disponibili.</Text>
        <Text style={styles.emptySubtext}>I tuoi ordini appariranno qui</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={keyExtractor}
        renderItem={renderOrderItem}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={8}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['tomato']}
            tintColor="tomato"
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
    color: 'gray',
  },
  orderCard: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    marginVertical: 10,
    borderRadius: 10,
    elevation: 3,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  details: {
    fontSize: 14,
    color: 'gray',
    marginBottom: 5,
  },
  headerTitle: {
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
  refreshButton: {
    marginRight: 0,
    padding: 5,
  },
  // Empty state styles
  emptyIcon: {
    alignSelf: 'center',
    marginBottom: 16,
    marginTop: 50,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    color: '#999',
    marginTop: 8,
  },
  // Error state styles
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#e74c3c',
    marginTop: 50,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: 'tomato',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignSelf: 'center',
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // List styles
  listContainer: {
    paddingBottom: 20,
  },
  // Order card styles - updated
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  menuName: {
    fontSize: 16,
    color: '#34495e',
    marginBottom: 8,
    fontWeight: '500',
  },
  orderDate: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
    marginTop: 4,
  },
  // Status styles
  status: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  statusCompleted: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  statusDelivering: {
    backgroundColor: '#cce7ff',
    color: '#004085',
  },
  statusPreparing: {
    backgroundColor: '#fff3cd',
    color: '#856404',
  },
  statusCancelled: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
  },
  statusDefault: {
    backgroundColor: '#e2e3e5',
    color: '#383d41',
  },
});

export default OrdersScreen;
