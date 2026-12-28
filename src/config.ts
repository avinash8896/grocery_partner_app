import { Platform } from 'react-native';
import {
  API_HOST_ANDROID,
  API_HOST_IOS,
  API_BASE_PATH,
  SOCKET_URL as ENV_SOCKET_URL,
  APP_NAME as ENV_APP_NAME,
  BRAND_NAME as ENV_BRAND_NAME,
} from '@env';

const rawHost = Platform.OS === 'android' ? API_HOST_ANDROID : API_HOST_IOS;
export const API_HOST = (rawHost || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = `${API_HOST}${(API_BASE_PATH || '/api/v1').trim()}`;
export const SOCKET_URL = (ENV_SOCKET_URL || '').trim().replace(/\/+$/, '') || API_HOST;
export const APP_NAME = (ENV_APP_NAME || '').trim();
export const BRAND_NAME = (ENV_BRAND_NAME || '').trim();
