import React from 'react';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const HeaderRefreshButton = ({ onPress }) => {
  const navigation = useNavigation();

  const handlePress = () => {
    if (typeof onPress === 'function') {
      onPress(navigation);
    } else {
      // Emit an event so screens can listen if needed
      navigation.emit({ type: 'headerRefresh' });
    }
  };

  return (
    <TouchableOpacity onPress={handlePress} style={{ paddingHorizontal: 12, paddingVertical: 8 }} accessibilityLabel="Aggiorna">
      <Ionicons name="refresh" size={24} color="tomato" />
    </TouchableOpacity>
  );
};

export default HeaderRefreshButton;
