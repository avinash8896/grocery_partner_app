import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

const KEYS = {
  accessToken: 'gb_rider_access',
  refreshToken: 'gb_rider_refresh',
  user: 'gb_rider_user',
};

let accessMem: string | null = null;
let refreshMem: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export async function loadSession() {
  const [at, rt, userRaw] = await Promise.all([
    AsyncStorage.getItem(KEYS.accessToken),
    AsyncStorage.getItem(KEYS.refreshToken),
    AsyncStorage.getItem(KEYS.user),
  ]);
  accessMem = at;
  refreshMem = rt;
  return { accessToken: at, user: userRaw ? JSON.parse(userRaw) : null };
}

export async function saveSession({
  accessToken,
  refreshToken,
  user,
}: {
  accessToken: string;
  refreshToken: string;
  user: unknown;
}) {
  accessMem = accessToken;
  refreshMem = refreshToken;
  await Promise.all([
    AsyncStorage.setItem(KEYS.accessToken, accessToken),
    AsyncStorage.setItem(KEYS.refreshToken, refreshToken),
    AsyncStorage.setItem(KEYS.user, JSON.stringify(user)),
  ]);
}

export async function clearSession() {
  accessMem = null;
  refreshMem = null;
  await AsyncStorage.multiRemove([KEYS.accessToken, KEYS.refreshToken, KEYS.user]);
}

async function tryRefresh(): Promise<string | null> {
  if (!refreshMem) return null;
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/mobile/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refreshMem }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('refresh_failed');
        const json = await res.json();
        await saveSession(json.data);
        return json.data.accessToken as string;
      })
      .catch(async () => {
        await clearSession();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(
  path: string,
  options: { method?: string; body?: unknown; skipAuth?: boolean } = {},
  _retry = false
): Promise<any> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!options.skipAuth && accessMem) headers.Authorization = `Bearer ${accessMem}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401 && !options.skipAuth && !_retry) {
    const token = await tryRefresh();
    if (token) return apiRequest(path, options, true);
  }

  const json = await res.json().catch(() => ({ message: 'Network error' }));
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}
