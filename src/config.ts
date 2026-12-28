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
const normalizedHost = (rawHost || '').trim().replace(/\/+$/, '');

if (!normalizedHost) {
  throw new Error(
    `Missing ${Platform.OS === 'android' ? 'API_HOST_ANDROID' : 'API_HOST_IOS'} in .env. Configure it and restart Metro with --reset-cache.`
  );
}
if (!__DEV__ && !normalizedHost.startsWith('https://')) {
  throw new Error('Release builds require an HTTPS API_HOST URL in .env.');
}

const rawPath = (API_BASE_PATH || '/api/v1').trim();
const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

export const API_HOST = normalizedHost;
export const API_BASE_URL = `${API_HOST}${normalizedPath}`;
export const SOCKET_URL = (ENV_SOCKET_URL || '').trim().replace(/\/+$/, '') || API_HOST;
export const APP_NAME = (ENV_APP_NAME || '').trim();
export const BRAND_NAME = (ENV_BRAND_NAME || ENV_APP_NAME || '').trim();
