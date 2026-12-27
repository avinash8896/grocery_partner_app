import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiRequest, saveSession } from '../services/api';
import { COLORS, SHADOW } from '../theme';
import { RiderUser } from '../types';
import { BikeIcon } from '../components/Icons';

interface Props {
  onSuccess: (user: RiderUser, token: string) => void;
}

export function LoginScreen({ onSuccess }: Props) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || password.length < 6) {
      setError('Enter your registered 10-digit rider phone and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/mobile/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: { phone: digits, password, app: 'DRIVER' },
      });
      await saveSession(res.data);
      onSuccess(res.data.user, res.data.accessToken);
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.badge}>
            <BikeIcon size={28} color="#10B981" />
          </View>
          <Text style={styles.brand}>GramBasket Rider</Text>
          <Text style={styles.sub}>
            Delivery Partner App • Pick up village orders, verify OTP, collect COD cash &amp; earn per trip.
          </Text>
        </View>

        <View style={[styles.card, SHADOW.card]}>
          <Text style={styles.title}>Partner Sign In</Text>
          <Text style={styles.hint}>Log in with the phone number created by your Block Admin.</Text>

          {error ? (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Rider Mobile Number</Text>
          <TextInput
            value={phone}
            onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 10))}
            placeholder="10-digit mobile number"
            placeholderTextColor="#94A3B8"
            keyboardType="phone-pad"
            maxLength={10}
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.pwdWrap}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPwd}
              style={[styles.input, { flex: 1, marginBottom: 0, borderWidth: 0 }]}
            />
            <Pressable onPress={() => setShowPwd((p) => !p)} style={styles.showBtn}>
              <Text style={styles.showTxt}>{showPwd ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>

          <Pressable
            disabled={loading}
            onPress={handleLogin}
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitTxt}>Start Delivering</Text>
            )}
          </Pressable>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Demo Seeded Rider Logins (tap to fill)</Text>
            <View style={styles.demoRow}>
              <Pressable
                onPress={() => {
                  setPhone('6666666666');
                  setPassword('ChangeMe@123');
                }}
                style={styles.demoChip}
              >
                <Text style={styles.demoName}>Ramesh (Bike)</Text>
                <Text style={styles.demoPhone}>6666666666</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setPhone('6666666602');
                  setPassword('ChangeMe@123');
                }}
                style={styles.demoChip}
              >
                <Text style={styles.demoName}>Sonu (EV)</Text>
                <Text style={styles.demoPhone}>6666666602</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.navy },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  hero: { paddingHorizontal: 22, paddingTop: 54, paddingBottom: 30 },
  badge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: 'rgba(16,185,129,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    marginBottom: 14,
  },
  brand: { fontSize: 32, fontWeight: '900', color: '#FFFFFF' },
  sub: { fontSize: 14, color: '#CBD5E1', marginTop: 6, lineHeight: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 38,
  },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  hint: { fontSize: 13, color: COLORS.muted, marginTop: 3, marginBottom: 18 },
  errBox: {
    backgroundColor: COLORS.dangerSoft,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errText: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.ink, marginBottom: 6 },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    paddingHorizontal: 14,
    fontSize: 16,
    color: COLORS.ink,
    marginBottom: 14,
    backgroundColor: '#F8FAFC',
  },
  pwdWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    backgroundColor: '#F8FAFC',
    marginBottom: 18,
  },
  showBtn: { paddingHorizontal: 14, paddingVertical: 12 },
  showTxt: { fontSize: 13, fontWeight: '700', color: COLORS.emeraldDark },
  submitBtn: {
    minHeight: 54,
    borderRadius: 15,
    backgroundColor: COLORS.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitTxt: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  demoBox: {
    marginTop: 22,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  demoTitle: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginBottom: 8 },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoChip: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 10,
  },
  demoName: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  demoPhone: { fontSize: 11, color: COLORS.emeraldDark, marginTop: 2, fontWeight: '700' },
});
