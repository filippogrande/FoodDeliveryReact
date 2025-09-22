// config/constants.js
// Configurazioni e costanti globali dell'app

// Route names
export const ROUTES = {
  HOME: 'Home',
  MENU: 'Menù',
  ORDERS: 'Ordini', 
  PROFILE: 'Profilo',
  MENU_LIST: 'MenuList',
  MENU_DETAIL: 'MenuDetail',
  ORDERS_LIST: 'Orders',
  DELIVERY_STATUS: 'DeliveryStatusScreen'
};

// Storage keys
export const STORAGE_KEYS = {
  LAST_SCREEN: 'lastScreen',
  PROFILE_DATA: 'profileData',
  NEAREST_MENU: 'nearestMenu',
  NEAREST_MENU_IMAGE: 'nearestMenuImage',
  ULTIMO_ORDINE: 'ultimoOrdine',
  USER_LOCATION: 'userLocation',
  USER_ADDRESS: 'userAddress'
};

// Cache TTL (Time To Live) in millisecondi
export const CACHE_TTL = {
  USER_ADDRESS: 5 * 60 * 1000, // 5 minuti
  MENU_DATA: 10 * 60 * 1000,   // 10 minuti
  ORDERS: 30 * 1000,           // 30 secondi
  PROFILE: 15 * 60 * 1000,     // 15 minuti
  MENU_IMAGE: 60 * 60 * 1000   // 1 ora
};

// Intervalli di aggiornamento
export const UPDATE_INTERVALS = {
  ORDER_STATUS: 5000,          // 5 secondi
  USER_ADDRESS: 5 * 60 * 1000, // 5 minuti
  MENU_LIST: 10 * 60 * 1000    // 10 minuti
};

// Stati degli ordini
export const ORDER_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED', 
  PREPARING: 'PREPARING',
  ON_DELIVERY: 'ON_DELIVERY',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED'
};

// Traduzioni degli stati
export const ORDER_STATUS_TRANSLATIONS = {
  [ORDER_STATUS.PENDING]: 'In attesa',
  [ORDER_STATUS.CONFIRMED]: 'Confermato',
  [ORDER_STATUS.PREPARING]: 'In preparazione',
  [ORDER_STATUS.ON_DELIVERY]: 'In consegna',
  [ORDER_STATUS.COMPLETED]: 'Consegnato',
  [ORDER_STATUS.CANCELLED]: 'Annullato'
};

// Colori degli stati
export const ORDER_STATUS_COLORS = {
  [ORDER_STATUS.PENDING]: '#FFA500',
  [ORDER_STATUS.CONFIRMED]: '#4169E1',
  [ORDER_STATUS.PREPARING]: '#FF6347',
  [ORDER_STATUS.ON_DELIVERY]: '#32CD32',
  [ORDER_STATUS.COMPLETED]: '#228B22',
  [ORDER_STATUS.CANCELLED]: '#DC143C'
};

// Stili comuni
export const COMMON_STYLES = {
  HEADER: {
    backgroundColor: '#fff',
    shadowColor: 'transparent',
    elevation: 0,
  borderBottomWidth: 0,
  },
  TITLE: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'tomato',
  },
  ADDRESS: {
    fontSize: 13,
    color: 'gray',
    textAlign: 'center',
    marginTop: 2,
    maxWidth: 420,
  }
};

// Coordinate di default (Roma)
export const DEFAULT_COORDINATES = {
  LATITUDE: 41.9028,
  LONGITUDE: 12.4964,
  LATITUDE_DELTA: 0.01,
  LONGITUDE_DELTA: 0.01
};

// Limiti di validazione
export const VALIDATION_LIMITS = {
  MAX_STRING_LENGTH: 255,
  MIN_CARD_NUMBER_LENGTH: 16,
  MAX_CARD_NUMBER_LENGTH: 16,
  CVV_LENGTH: 3,
  MIN_YEAR: new Date().getFullYear(),
  MAX_YEAR: new Date().getFullYear() + 20
};

// Timeout per richieste di rete
export const NETWORK_TIMEOUTS = {
  DEFAULT: 10000,     // 10 secondi
  LOCATION: 15000,    // 15 secondi 
  UPLOAD: 30000       // 30 secondi
};

// Messaggi di errore comuni
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Errore di connessione. Controlla la tua connessione internet.',
  INVALID_DATA: 'Dati non validi ricevuti dal server.',
  LOCATION_ERROR: 'Impossibile ottenere la posizione. Verifica le autorizzazioni.',
  GENERIC_ERROR: 'Si è verificato un errore. Riprova più tardi.',
  SESSION_EXPIRED: 'Sessione scaduta. Effettua nuovamente l\'accesso.'
};

// Configurazioni mappa
export const MAP_CONFIG = {
  PROVIDER: 'google',
  EDGE_PADDING: { top: 50, right: 50, bottom: 50, left: 50 },
  MARKERS: {
    RESTAURANT: { color: 'green', title: 'Ristorante' },
    DELIVERY: { color: 'red', title: 'Punto di consegna' },
    CURRENT: { color: 'blue', title: 'Posizione attuale' }
  }
};

export default {
  ROUTES,
  STORAGE_KEYS,
  CACHE_TTL,
  UPDATE_INTERVALS,
  ORDER_STATUS,
  ORDER_STATUS_TRANSLATIONS,
  ORDER_STATUS_COLORS,
  COMMON_STYLES,
  DEFAULT_COORDINATES,
  VALIDATION_LIMITS,
  NETWORK_TIMEOUTS,
  ERROR_MESSAGES,
  MAP_CONFIG
};
