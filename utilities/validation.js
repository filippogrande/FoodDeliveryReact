// utilities/validation.js
// Utility per validazioni comuni nell'app

/**
 * Valida se un valore è un numero valido
 */
export const isValidNumber = (value) => {
  return typeof value === 'number' && !isNaN(value) && isFinite(value);
};

/**
 * Valida se una stringa non è vuota
 */
export const isNonEmptyString = (value) => {
  return typeof value === 'string' && value.trim().length > 0;
};

/**
 * Valida se le coordinate sono valide
 */
export const isValidCoordinate = (lat, lng) => {
  return (
    isValidNumber(lat) &&
    isValidNumber(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};

/**
 * Valida se un oggetto coordinate è valido
 */
export const isValidLocationObject = (location) => {
  return (
    location &&
    typeof location === 'object' &&
    isValidCoordinate(location.lat, location.lng)
  );
};

/**
 * Valida un ID menù
 */
export const isValidMenuId = (mid) => {
  if (typeof mid === 'string') {
    const parsed = parseInt(mid, 10);
    return !isNaN(parsed) && parsed > 0;
  }
  return isValidNumber(mid) && mid > 0;
};

/**
 * Valida un ID ordine
 */
export const isValidOrderId = (oid) => {
  if (typeof oid === 'string') {
    const parsed = parseInt(oid, 10);
    return !isNaN(parsed) && parsed > 0;
  }
  return isValidNumber(oid) && oid > 0;
};

/**
 * Valida dati di profilo
 */
export const validateProfileData = (profileData) => {
  const errors = [];

  if (!isNonEmptyString(profileData.nome)) {
    errors.push('Il nome è obbligatorio');
  }

  if (!isNonEmptyString(profileData.cognome)) {
    errors.push('Il cognome è obbligatorio');
  }

  if (!isNonEmptyString(profileData.nomeCarta)) {
    errors.push('Il nome sulla carta è obbligatorio');
  }

  if (!profileData.numeroCarta || profileData.numeroCarta.length !== 16) {
    errors.push('Il numero carta deve essere di 16 cifre');
  }

  const mese = parseInt(profileData.meseScadenza);
  if (!mese || mese < 1 || mese > 12) {
    errors.push('Il mese di scadenza deve essere tra 01 e 12');
  }

  const anno = parseInt(profileData.annoScadenza);
  if (!anno || anno < new Date().getFullYear()) {
    errors.push('L\'anno di scadenza non può essere nel passato');
  }

  if (!profileData.cvv || profileData.cvv.length !== 3) {
    errors.push('Il CVV deve essere di 3 cifre');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Valida un oggetto menu
 */
export const isValidMenu = (menu) => {
  return (
    menu &&
    typeof menu === 'object' &&
    isValidMenuId(menu.mid) &&
    isNonEmptyString(menu.name) &&
    isValidNumber(menu.price) &&
    menu.price > 0
  );
};

/**
 * Valida un oggetto ordine
 */
export const isValidOrder = (order) => {
  return (
    order &&
    typeof order === 'object' &&
    isValidOrderId(order.oid) &&
    isNonEmptyString(order.status) &&
    order.timestamp
  );
};

/**
 * Sanitizza una stringa rimuovendo caratteri pericolosi
 */
export const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/[<>]/g, '');
};

/**
 * Valida e sanitizza l'input utente
 */
export const validateAndSanitizeInput = (input, maxLength = 255) => {
  if (typeof input !== 'string') return '';
  
  const sanitized = sanitizeString(input);
  return sanitized.length <= maxLength ? sanitized : sanitized.substring(0, maxLength);
};

/**
 * Valida un timestamp
 */
export const isValidTimestamp = (timestamp) => {
  if (!timestamp) return false;
  
  const date = new Date(timestamp);
  return date instanceof Date && !isNaN(date.getTime());
};

/**
 * Valida uno stato di ordine
 */
export const isValidOrderStatus = (status) => {
  const validStatuses = ['PENDING', 'CONFIRMED', 'PREPARING', 'ON_DELIVERY', 'COMPLETED', 'CANCELLED'];
  return validStatuses.includes(status);
};

export default {
  isValidNumber,
  isNonEmptyString,
  isValidCoordinate,
  isValidLocationObject,
  isValidMenuId,
  isValidOrderId,
  validateProfileData,
  isValidMenu,
  isValidOrder,
  sanitizeString,
  validateAndSanitizeInput,
  isValidTimestamp,
  isValidOrderStatus,
};
