import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { useBranding } from '../context/BrandingContext';
import { BRAND_NAME } from '../config';
import { COLORS, SHADOW, getRiderTheme } from '../theme';
import { RiderUser } from '../types';
import { BikeIcon } from '../components/Icons';

function normalizeIndianPhoneInput(raw: string) {
  let digits = raw.replace(/\D/g, '');
  if (digits.length >= 14 && digits.startsWith('0091')) digits = digits.slice(4);
  else if (digits.length >= 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length >= 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 10);
}

interface Props {
  onSuccess: (user: RiderUser, token: string) => void;
}

export function LoginScreen({ onSuccess }: Props) {
  const { branding, setBranding } = useBranding();
  const rTheme = getRiderTheme(branding);
  const logoSrc = branding.logoThumbUrl || branding.logoUrl;

  const [mode, setMode] = useState<'OTP' | 'PASSWORD'>('OTP');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [storeCode, setStoreCode] = useState(branding.brandSlug || '');
  const [codeLoading, setCodeLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleApplyStoreCode = async () => {
    setError('');
    const clean = storeCode.trim().toLowerCase();
    setCodeLoading(true);
    try {
      const path = clean
        ? `/branding/public?tenant=${encodeURIComponent(clean)}`
        : '/branding/public';
      const res = await apiRequest(path, { skipAuth: true });
      if (res.data?.branding) {
        setBranding(res.data.branding);
        setStoreCode(res.data.branding.brandSlug || '');
        setShowCodeBox(false);
      }
    } catch {
      setError('Store code not found. Clear box to reset default branding.');
    } finally {
      setCodeLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setError('');
    const digits = normalizeIndianPhoneInput(phone);
    if (digits.length !== 10) {
      setError('Enter your registered 10-digit rider phone.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/mobile/auth/otp/request', {
        method: 'POST',
        skipAuth: true,
        body: { phone: digits, app: 'DRIVER' },
      });
      setOtpSent(true);
      setOtp('');
      setCooldown(res.data?.cooldownSeconds ?? 60);
    } catch (err: any) {
      setError(err.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    const digits = normalizeIndianPhoneInput(phone);
    if (otp.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit OTP received via SMS.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest('/mobile/auth/otp/verify', {
        method: 'POST',
        skipAuth: true,
        body: { phone: digits, otp: otp.trim(), app: 'DRIVER' },
      });
      await saveSession(res.data);
      onSuccess(res.data.user, res.data.accessToken);
    } catch (err: any) {
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async () => {
    setError('');
    const digits = normalizeIndianPhoneInput(phone);
    if (digits.length !== 10 || password.length < 6) {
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
      style={[styles.root, { backgroundColor: rTheme.headerBg }]}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          {logoSrc ? (
            <View style={styles.logoWrap}>
              <Image source={{ uri: logoSrc }} style={styles.logoImg} resizeMode="contain" />
            </View>
          ) : (
            <View style={[styles.badge, { borderColor: rTheme.primary }]}>
              <BikeIcon size={28} color={rTheme.primary} />
            </View>
          )}
          <Text style={[styles.brand, { color: rTheme.onHeader }]}>
            {branding.brandName || BRAND_NAME} Rider
          </Text>
          <Text style={[styles.sub, { color: rTheme.headerMuted }]}>
            {branding.tagline || 'Delivery Partner App'} • Pick up orders, verify OTP, collect COD &amp; earn per trip.
          </Text>
          <Pressable onPress={() => setShowCodeBox((v) => !v)} style={styles.codeToggle}>
            <Text style={[styles.codeToggleTxt, { color: rTheme.onHeader }]}>
              {showCodeBox ? 'Hide Store Code' : 'Have a Hub / Store Code?'}
            </Text>
          </Pressable>
          {showCodeBox && (
            <View style={styles.codeRow}>
              <TextInput
                value={storeCode}
                onChangeText={setStoreCode}
                placeholder="e.g. rampur-fresh"
                placeholderTextColor="rgba(255,255,255,0.55)"
                autoCapitalize="none"
                style={styles.codeInput}
              />
              <Pressable
                onPress={handleApplyStoreCode}
                disabled={codeLoading}
                style={[styles.codeBtn, { backgroundColor: rTheme.primary }]}
              >
                <Text style={[styles.codeBtnTxt, { color: rTheme.onPrimary }]}>
                  {codeLoading ? '...' : 'Apply'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={[styles.card, SHADOW.card]}>
          <Text style={styles.title}>Partner Sign In</Text>
          <Text style={styles.hint}>Log in with the phone number created by your Block Admin.</Text>

          <View style={styles.modeWrap}>
            {(['OTP', 'PASSWORD'] as const).map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    setMode(m);
                    setError('');
                    if (m !== mode) {
                      setOtpSent(false);
                      setOtp('');
                      setCooldown(0);
                    }
                  }}
                  style={[styles.modeBtn, active && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeTxt, active && styles.modeTxtActive]}>
                    {m === 'OTP' ? 'SMS OTP' : 'Password'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {error ? (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Rider Mobile Number</Text>
          <TextInput
            value={phone}
            editable={mode === 'PASSWORD' || !otpSent}
            onChangeText={(t) => setPhone(normalizeIndianPhoneInput(t))}
            placeholder="10-digit mobile number"
            placeholderTextColor="#94A3B8"
            keyboardType="phone-pad"
            maxLength={20}
            style={[styles.input, mode === 'OTP' && otpSent && { backgroundColor: '#E2E8F0' }]}
          />

          {mode === 'OTP' ? (
            <>
              {otpSent ? (
                <>
                  <View style={styles.otpLabelRow}>
                    <Text style={styles.label}>6-digit SMS OTP</Text>
                    <Pressable
                      onPress={() => {
                        setOtpSent(false);
                        setCooldown(0);
                        setOtp('');
                        setError('');
                      }}
                    >
                      <Text style={[styles.linkTxt, { color: rTheme.primaryDark }]}>Change number</Text>
                    </Pressable>
                  </View>
                  <TextInput
                    value={otp}
                    onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="sms-otp"
                    maxLength={6}
                    style={[styles.input, styles.otpInput]}
                  />
                </>
              ) : null}

              <Pressable
                disabled={loading}
                onPress={otpSent ? handleVerifyOtp : handleSendOtp}
                style={[
                  styles.submitBtn,
                  { backgroundColor: rTheme.primary },
                  loading && { opacity: 0.7 },
                ]}
              >
                {loading ? (
                  <ActivityIndicator color={rTheme.onPrimary} />
                ) : (
                  <Text style={[styles.submitTxt, { color: rTheme.onPrimary }]}>
                    {otpSent ? 'Verify & Start Delivering' : 'Send OTP'}
                  </Text>
                )}
              </Pressable>

              {otpSent ? (
                <Pressable
                  disabled={cooldown > 0 || loading}
                  onPress={handleSendOtp}
                  style={styles.resendWrap}
                >
                  <Text style={[styles.resendTxt, cooldown > 0 && { opacity: 0.5 }]}>
                    {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <>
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
                  <Text style={[styles.showTxt, { color: rTheme.primaryDark }]}>
                    {showPwd ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>

              <Pressable
                disabled={loading}
                onPress={handlePasswordLogin}
                style={[
                  styles.submitBtn,
                  { backgroundColor: rTheme.primary },
                  loading && { opacity: 0.7 },
                ]}
              >
                {loading ? (
                  <ActivityIndicator color={rTheme.onPrimary} />
                ) : (
                  <Text style={[styles.submitTxt, { color: rTheme.onPrimary }]}>Start Delivering</Text>
                )}
              </Pressable>
            </>
          )}

          {__DEV__ ? (
            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>Demo Seeded Rider Logins (dev only)</Text>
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
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.navy },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  hero: { paddingHorizontal: 22, paddingTop: 54, paddingBottom: 30 },
  logoWrap: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoImg: { width: '100%', height: '100%' },
  badge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 14,
  },
  brand: { fontSize: 32, fontWeight: '900', color: '#FFFFFF' },
  sub: { fontSize: 14, color: '#CBD5E1', marginTop: 6, lineHeight: 20 },
  codeToggle: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  codeToggleTxt: { fontSize: 12, fontWeight: '700' },
  codeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  codeInput: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 12,
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  codeBtn: { borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  codeBtnTxt: { fontSize: 13, fontWeight: '800' },
  card: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 38,
  },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  hint: { fontSize: 13, color: COLORS.muted, marginTop: 3, marginBottom: 14 },
  modeWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  modeBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  modeBtnActive: { backgroundColor: '#FFFFFF', elevation: 1 },
  modeTxt: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  modeTxtActive: { color: COLORS.ink, fontWeight: '800' },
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
  otpLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkTxt: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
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
  otpInput: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 10,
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
  resendWrap: { alignItems: 'center', paddingTop: 12 },
  resendTxt: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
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
