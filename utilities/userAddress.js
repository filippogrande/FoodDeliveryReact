import { getUserLocation } from './Location.js';
import { getAddressFromCoordinates } from './Geocode.js';
export const getUserFormattedAddress = async () => {
  const coords = await getUserLocation();
  const addr = await getAddressFromCoordinates(coords.latitude, coords.longitude);
  return addr.formattedAddress;
};
