import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import {
  apiRequest,
  clearCachedBranding,
  clearSession,
  getRefreshToken,
  loadCachedBranding,
  loadSession,
  saveCachedBranding,
  setOnSessionExpired,
} from './src/services/api';
import { connectRiderSocket, disconnectRiderSocket } from './src/services/socket';
import { BrandingProvider } from './src/context/BrandingContext';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { COLORS, DEFAULT_BRANDING, getRiderTheme } from './src/theme';
import { BrandingConfig, RiderUser } from './src/types';
import { BikeIcon, UserIcon, WalletIcon } from './src/components/Icons';
import { LoginScreen } from './src/screens/LoginScreen';
import { DeliveriesScreen } from './src/screens/DeliveriesScreen';
import { EarningsScreen } from './src/screens/EarningsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';

type Tab = 'DELIVERIES' | 'EARNINGS' | 'PROFILE';

function RiderApp() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<RiderUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('DELIVERIES');
  const [signal, setSignal] = useState(0);
  const [branding, setBrandingState] = useState<BrandingConfig>(DEFAULT_BRANDING);

  const setBranding = useCallback((next: BrandingConfig | null | undefined) => {
    if (!next) return;
    const merged: BrandingConfig = { ...DEFAULT_BRANDING, ...next };
    setBrandingState(merged);
    saveCachedBranding(merged).catch(() => {});
  }, []);

  const rTheme = getRiderTheme(branding);

  useEffect(() => {
    Promise.all([loadSession(), loadCachedBranding()])
      .then(([s, cachedBranding]) => {
        if (cachedBranding) setBrandingState({ ...DEFAULT_BRANDING, ...cachedBranding });
        if (s.user && s.accessToken) {
          setUser(s.user);
          setToken(s.accessToken);
          if (s.user.branding) setBrandingState({ ...DEFAULT_BRANDING, ...s.user.branding });
        }
      })
      .catch(() => {})
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    connectRiderSocket(
      token,
      () => {
        if (alive) setSignal((n) => n + 1);
      },
      () => {
        apiRequest('/branding/me')
          .then((res) => {
            if (alive) setBranding(res.data?.branding);
          })
          .catch(() => {});
      }
    );
    return () => {
      alive = false;
      disconnectRiderSocket();
    };
  }, [token, setBranding]);

  useEffect(() => {
    setOnSessionExpired(() => {
      disconnectRiderSocket();
      clearCachedBranding().catch(() => {});
      setBrandingState(DEFAULT_BRANDING);
      setUser(null);
      setToken(null);
      setTab('DELIVERIES');
    });
    return () => setOnSessionExpired(null);
  }, []);

  const handleLogout = async () => {
    const refreshToken = getRefreshToken();
    // Fire logout notification without blocking local sign-out on flaky 2G/3G networks
    apiRequest('/mobile/auth/logout', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
      timeoutMs: 4000,
    }).catch(() => {});

    disconnectRiderSocket();
    try {
      await clearSession();
    } catch {
      // ignore storage failure on sign-out
    }
    try {
      await clearCachedBranding();
    } catch {
      // ignore storage failure on sign-out
    }
    setBrandingState(DEFAULT_BRANDING);
    setUser(null);
    setToken(null);
    setTab('DELIVERIES');
  };

  if (booting) {
    return (
      <View style={[styles.boot, { backgroundColor: rTheme.headerBg }]}>
        <ActivityIndicator size="large" color={rTheme.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <BrandingProvider value={{ branding, setBranding }}>
        <SafeAreaView style={{ flex: 1, backgroundColor: rTheme.headerBg }} edges={['top', 'bottom']}>
          <StatusBar
            barStyle={rTheme.onHeader === '#FFFFFF' ? 'light-content' : 'dark-content'}
          />
          <LoginScreen
            onSuccess={(u, at) => {
              if (u.branding) setBranding(u.branding);
              setUser(u);
              setToken(at);
            }}
          />
        </SafeAreaView>
      </BrandingProvider>
    );
  }

  return (
    <BrandingProvider value={{ branding, setBranding }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: rTheme.headerBg }} edges={['top', 'bottom']}>
        <StatusBar
          barStyle={rTheme.onHeader === '#FFFFFF' ? 'light-content' : 'dark-content'}
        />
        <View style={styles.body}>
          {tab === 'DELIVERIES' ? (
            <DeliveriesScreen refreshSignal={signal} />
          ) : tab === 'EARNINGS' ? (
            <EarningsScreen refreshSignal={signal} />
          ) : (
            <ProfileScreen user={user} onLogout={handleLogout} />
          )}
        </View>

        <View style={styles.tabBar}>
          {[
            { id: 'DELIVERIES' as Tab, label: 'Deliveries', Icon: BikeIcon },
            { id: 'EARNINGS' as Tab, label: 'Earnings', Icon: WalletIcon },
            { id: 'PROFILE' as Tab, label: 'Profile', Icon: UserIcon },
          ].map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <Pressable key={id} onPress={() => setTab(id)} style={styles.tabItem}>
                <Icon color={active ? rTheme.primaryDark : '#64748B'} size={22} />
                <Text
                  style={[styles.tabLabel, active && { color: rTheme.primaryDark, fontWeight: '800' }]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </BrandingProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <RiderApp />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: COLORS.navy, alignItems: 'center', justifyContent: 'center' },
  darkSafe: { flex: 1, backgroundColor: COLORS.navy },
  body: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingVertical: 8,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 },
  tabLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
});
