import { Platform } from 'react-native';

// Android emulator maps host localhost -> 10.0.2.2
// For a REAL physical phone on Wi-Fi, replace with your PC's LAN IP (e.g., http://192.168.1.10:5000)
const DEFAULT_HOST = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export const API_HOST = DEFAULT_HOST;
export const API_BASE_URL = `${API_HOST}/api/v1`;
export const SOCKET_URL = API_HOST;
export const APP_NAME = 'GramBasket Rider';
