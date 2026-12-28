import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

const KEYS = {
  accessToken: 'gb_rider_access',
  refreshToken: 'gb_rider_refresh',
  user: 'gb_rider_user',
  branding: 'gb_rider_branding',
};

let accessMem: string | null = null;
let refreshMem: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let authEpoch = 0;
let sessionExpiredHandler: (() => void) | null = null;

export function setOnSessionExpired(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

export function getAccessToken() {
  return accessMem;
}

export function getRefreshToken() {
  return refreshMem;
}

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadCachedBranding() {
  const raw = await AsyncStorage.getItem(KEYS.branding);
  return safeJsonParse<any>(raw, null);
}

export async function saveCachedBranding(branding: unknown) {
  if (!branding) return;
  await AsyncStorage.setItem(KEYS.branding, JSON.stringify(branding));
}

export async function clearCachedBranding() {
  await AsyncStorage.removeItem(KEYS.branding);
}

export async function loadSession() {
  const [at, rt, userRaw] = await Promise.all([
    AsyncStorage.getItem(KEYS.accessToken),
    AsyncStorage.getItem(KEYS.refreshToken),
    AsyncStorage.getItem(KEYS.user),
  ]);
  accessMem = at;
  refreshMem = rt;
  return { accessToken: at, user: safeJsonParse<any>(userRaw, null) };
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
  const writes: Promise<void>[] = [
    AsyncStorage.setItem(KEYS.accessToken, accessToken),
    AsyncStorage.setItem(KEYS.refreshToken, refreshToken),
    AsyncStorage.setItem(KEYS.user, JSON.stringify(user)),
  ];
  const maybeBranding = (user as { branding?: unknown } | null)?.branding;
  if (maybeBranding) {
    writes.push(AsyncStorage.setItem(KEYS.branding, JSON.stringify(maybeBranding)));
  }
  await Promise.all(writes);
}

export async function clearSession() {
  authEpoch += 1;
  accessMem = null;
  refreshMem = null;
  await Promise.all([
    AsyncStorage.removeItem(KEYS.accessToken),
    AsyncStorage.removeItem(KEYS.refreshToken),
    AsyncStorage.removeItem(KEYS.user),
  ]);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('Network timeout. Check your internet connection.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function tryRefresh(): Promise<string | null> {
  if (!refreshMem) {
    await clearSession();
    sessionExpiredHandler?.();
    return null;
  }
  if (!refreshPromise) {
    const startEpoch = authEpoch;
    const rt = refreshMem;
    refreshPromise = fetchWithTimeout(`${API_BASE_URL}/mobile/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          if (startEpoch === authEpoch) {
            await clearSession();
            sessionExpiredHandler?.();
          }
          return null;
        }
        if (!res.ok) {
          // Transient server failure (5xx/429) — keep session intact so user can retry.
          return null;
        }
        const json = await res.json().catch(() => null);
        if (!json?.data?.accessToken || startEpoch !== authEpoch) return null;
        await saveSession(json.data);
        return json.data.accessToken as string;
      })
      .catch(() => {
        // Network timeout / offline — never log the user out on transient errors.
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
  options: { method?: string; body?: unknown; skipAuth?: boolean; timeoutMs?: number } = {},
  _retry = false
): Promise<any> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!options.skipAuth && accessMem) headers.Authorization = `Bearer ${accessMem}`;

  const res = await fetchWithTimeout(
    `${API_BASE_URL}${path}`,
    {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    },
    options.timeoutMs ?? 15000
  );

  if (res.status === 401 && !options.skipAuth && !_retry) {
    const token = await tryRefresh();
    if (token) return apiRequest(path, options, true);
  }

  const json = await res.json().catch(() => ({ message: 'Network error' }));
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json;
}
