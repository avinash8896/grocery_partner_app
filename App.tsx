import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { apiRequest, clearSession, loadSession } from './src/services/api';
import { connectRiderSocket, disconnectRiderSocket } from './src/services/socket';
import { COLORS } from './src/theme';
import { RiderUser } from './src/types';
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

  useEffect(() => {
    loadSession()
      .then((s) => {
        if (s.user && s.accessToken) {
          setUser(s.user);
          setToken(s.accessToken);
        }
      })
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    connectRiderSocket(token, () => setSignal((n) => n + 1));
    return () => disconnectRiderSocket();
  }, [token]);

  const handleLogout = async () => {
    try {
      await apiRequest('/mobile/auth/logout', { method: 'POST', body: {} });
    } catch {
      // ignore
    }
    disconnectRiderSocket();
    await clearSession();
    setUser(null);
    setToken(null);
    setTab('DELIVERIES');
  };

  if (booting) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={COLORS.emerald} />
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.darkSafe} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />
        <LoginScreen
          onSuccess={(u, at) => {
            setUser(u);
            setToken(at);
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.darkSafe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />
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
              <Icon color={active ? COLORS.emeraldDark : '#64748B'} size={22} />
              <Text style={[styles.tabLabel, active && { color: COLORS.emeraldDark, fontWeight: '800' }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <RiderApp />
    </SafeAreaProvider>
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
