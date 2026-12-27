import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { openPhoneCall } from '../utils/linking';
import { useBranding } from '../context/BrandingContext';
import { COLORS, SHADOW, getRiderTheme } from '../theme';
import { RiderUser } from '../types';
import { PhoneIcon } from '../components/Icons';

export function ProfileScreen({ user, onLogout }: { user: RiderUser; onLogout: () => void }) {
  const { branding } = useBranding();
  const rTheme = getRiderTheme(branding);
  const logoSrc = branding.logoThumbUrl || branding.logoUrl;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { backgroundColor: rTheme.headerBg }]}>
        {logoSrc ? (
          <View style={styles.logoWrap}>
            <Image source={{ uri: logoSrc }} style={styles.logoImg} resizeMode="contain" />
          </View>
        ) : (
          <View style={[styles.avatar, { backgroundColor: rTheme.primary }]}>
            <Text style={[styles.avatarTxt, { color: rTheme.onPrimary }]}>
              {user.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <Text style={[styles.name, { color: rTheme.onHeader }]}>
          {user.driver?.fullName || user.name}
        </Text>
        <Text style={[styles.phone, { color: rTheme.headerMuted }]}>
          +91 {user.phone} • {branding.brandName}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, SHADOW.card]}>
          <Text style={styles.cardTitle}>Vehicle &amp; Zone Details</Text>
          <Text style={styles.row}>
            <Text style={styles.bold}>Vehicle: </Text>
            {user.driver?.vehicleType || 'BIKE'} {user.driver?.vehicleNumber || ''}
          </Text>
          <Text style={styles.row}>
            <Text style={styles.bold}>Base Village: </Text>
            {user.driver?.villageName || '—'}
          </Text>
          <Text style={styles.row}>
            <Text style={styles.bold}>Block Hub: </Text>
            {user.zone?.zoneName || '—'} ({user.zone?.radiusKm || 6} km)
          </Text>
          <Text style={styles.row}>
            <Text style={styles.bold}>Total Trips: </Text>
            {user.driver?.totalDeliveries ?? 0}
          </Text>
        </View>

        {user.zone?.adminPhone ? (
          <View style={[styles.card, SHADOW.card]}>
            <Text style={styles.cardTitle}>Block Admin Contact</Text>
            <Pressable
              onPress={() => openPhoneCall(user.zone!.adminPhone)}
              style={styles.callAdminBtn}
            >
              <PhoneIcon size={16} color={COLORS.sky} />
              <Text style={styles.callAdminTxt}>
                Call {user.zone.adminName} ({user.zone.adminPhone})
              </Text>
            </Pressable>
          </View>
        ) : null}

        <Pressable onPress={onLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutTxt}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.navy,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  logoWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoImg: { width: '100%', height: '100%' },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarTxt: { fontSize: 28, fontWeight: '900' },
  name: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  phone: { fontSize: 13, color: '#6EE7B7', marginTop: 2, fontWeight: '700' },
  scroll: { padding: 16, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, gap: 6 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginBottom: 4 },
  row: { fontSize: 13.5, color: COLORS.ink },
  bold: { fontWeight: '800' },
  callAdminBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.skySoft,
    paddingVertical: 13,
    borderRadius: 12,
  },
  callAdminTxt: { fontSize: 13.5, fontWeight: '800', color: '#0369A1' },
  logoutBtn: {
    borderRadius: 14,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutTxt: { fontSize: 15, fontWeight: '800', color: COLORS.danger },
});
