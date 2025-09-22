/**
 * Utility per calcolare il tempo rimanente fino alla consegna
 * @param {string|number} expectedDeliveryTimestamp - Timestamp di consegna prevista
 * @returns {string} - Stringa descrittiva del tempo rimanente
 */
export const calculateTimeRemaining = (expectedDeliveryTimestamp) => {
  if (!expectedDeliveryTimestamp) return '';
  
  const now = Date.now();
  const eta = new Date(expectedDeliveryTimestamp) - now;
  
  if (eta <= 0) {
    return "In arrivo...";
  }
  
  const min = Math.floor(eta / 60000);
  const sec = Math.floor((eta % 60000) / 1000);
  
  if (min > 1) {
    return `Mancano circa ${min} minuti`;
  } else if (min === 1) {
    return sec > 30 ? "Manca circa 1 minuto" : "Mancano circa 30 secondi";
  } else if (sec > 30) {
    return "Mancano circa 1 minuto";
  } else {
    return "Mancano circa 30 secondi";
  }
};

/**
 * Formatta il timestamp per la visualizzazione
 * @param {string|number} timestamp - Timestamp da formattare
 * @returns {string} - Stringa formattata
 */
export const formatTimestamp = (timestamp) => {
  if (!timestamp) return 'N/A';
  return new Date(timestamp).toLocaleString();
};

/**
 * Traduce lo stato dell'ordine in italiano
 * @param {string} status - Stato dell'ordine
 * @returns {string} - Stato tradotto
 */
export const translateOrderStatus = (status) => {
  const statusMap = {
    'COMPLETED': 'Consegnato all\'utente',
    'ON_DELIVERY': 'In consegna',
    'PREPARING': 'In preparazione',
    'PENDING': 'In attesa',
    'CANCELLED': 'Annullato'
  };
  
  return statusMap[status] || status || 'N/A';
};

/**
 * Formatta la data di un ordine per la visualizzazione nelle liste
 * @param {string|number} timestamp - Timestamp dell'ordine
 * @returns {string} - Data formattata
 */
export const formatOrderDate = (timestamp) => {
  if (!timestamp) return 'Data non disponibile';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diffTime = now - date;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    return `Oggi alle ${date.toLocaleTimeString('it-IT', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })}`;
  } else if (diffDays === 1) {
    return `Ieri alle ${date.toLocaleTimeString('it-IT', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })}`;
  } else if (diffDays < 7) {
    return `${diffDays} giorni fa`;
  } else {
    return date.toLocaleDateString('it-IT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
};

/**
 * Ottiene il testo dello stato dell'ordine per la UI
 * @param {string} status - Stato dell'ordine
 * @returns {string} - Testo dello stato
 */
export const getOrderStatusText = (status) => {
  const statusMap = {
    'COMPLETED': 'Completato',
    'DELIVERED': 'Consegnato', 
    'ON_DELIVERY': 'In consegna',
    'DELIVERING': 'In consegna',
    'PREPARING': 'In preparazione',
    'PENDING': 'In attesa',
    'ACCEPTED': 'Accettato',
    'CANCELLED': 'Annullato',
    'FAILED': 'Fallito'
  };
  
  return statusMap[status?.toUpperCase()] || status || 'Sconosciuto';
};

/**
 * Verifica se un ordine è attivo (non completato/cancellato)
 * @param {string} status - Stato dell'ordine
 * @returns {boolean} - True se l'ordine è attivo
 */
export const isOrderActive = (status) => {
  const activeStatuses = ['PREPARING', 'ON_DELIVERY', 'DELIVERING', 'ACCEPTED', 'PENDING'];
  return activeStatuses.includes(status?.toUpperCase());
};

/**
 * Ottiene la priorità di un ordine per l'ordinamento
 * @param {string} status - Stato dell'ordine
 * @returns {number} - Priorità (numero più basso = priorità più alta)
 */
export const getOrderPriority = (status) => {
  const priorityMap = {
    'ON_DELIVERY': 1,
    'DELIVERING': 1,
    'PREPARING': 2,
    'ACCEPTED': 3,
    'PENDING': 4,
    'COMPLETED': 5,
    'DELIVERED': 5,
    'CANCELLED': 6,
    'FAILED': 7
  };
  
  return priorityMap[status?.toUpperCase()] || 8;
};
