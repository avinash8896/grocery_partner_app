import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiRequest } from '../services/api';
import { useBranding } from '../context/BrandingContext';
import { COLORS, SHADOW, getRiderTheme } from '../theme';
import { RiderDashboard, RiderOrder } from '../types';

export function EarningsScreen({ refreshSignal }: { refreshSignal: number }) {
  const { branding, setBranding } = useBranding();
  const rTheme = getRiderTheme(branding);
  const [dashboard, setDashboard] = useState<RiderDashboard | null>(null);
  const [completed, setCompleted] = useState<RiderOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [dRes, oRes] = await Promise.all([
        apiRequest('/driver-app/dashboard'),
        apiRequest('/driver-app/orders?tab=completed'),
      ]);
      setDashboard(dRes.data);
      if (dRes.data?.branding) setBranding(dRes.data.branding);
      setCompleted(oRes.data || []);
    } catch (err: any) {
      setError(err?.message || 'Could not load earnings.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setBranding]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { backgroundColor: rTheme.headerBg }]}>
        <Text style={[styles.headerTitle, { color: rTheme.onHeader }]}>Earnings &amp; COD Cash</Text>
        <Text style={[styles.headerSub, { color: rTheme.headerMuted }]}>
          {branding.brandName} • Deposit COD cash to your Block Admin
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={rTheme.primaryDark} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
        >
          <View style={styles.kpiGrid}>
            <View style={[styles.kpiCard, { backgroundColor: COLORS.amberSoft, borderColor: '#FDE68A' }]}>
              <Text style={styles.kpiLabel}>Cash in Hand (Due)</Text>
              <Text style={[styles.kpiVal, { color: '#92400E' }]}>
                ₹{dashboard?.driver.cashInHandRupees ?? 0}
              </Text>
            </View>
            <View style={[styles.kpiCard, { backgroundColor: COLORS.emeraldSoft, borderColor: '#A7F3D0' }]}>
              <Text style={styles.kpiLabel}>Total Earned</Text>
              <Text style={[styles.kpiVal, { color: '#065F46' }]}>
                ₹{dashboard?.driver.totalEarnedRupees ?? 0}
              </Text>
            </View>
          </View>

          <View style={[styles.infoCard, SHADOW.card]}>
            <Text style={styles.infoTitle}>How COD Settlement Works</Text>
            <Text style={styles.infoBody}>
              1. Collect cash from customer after verifying 4-digit OTP.{'\n'}
              2. Hand over collected cash to your Block Admin.{'\n'}
              3. Admin marks your deposit settled &amp; pays your trip earnings.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            Completed Deliveries ({completed.length})
          </Text>

          {error ? (
            <View style={[styles.empty, SHADOW.card, { gap: 10 }]}>
              <Text style={[styles.emptyTxt, { color: COLORS.danger, fontWeight: '700', textAlign: 'center' }]}>
                {error}
              </Text>
              <Pressable
                onPress={() => load(true)}
                style={{ backgroundColor: rTheme.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 }}
              >
                <Text style={{ color: rTheme.onPrimary, fontWeight: '800', fontSize: 12.5 }}>Retry</Text>
              </Pressable>
            </View>
          ) : completed.length === 0 ? (
            <View style={[styles.empty, SHADOW.card]}>
              <Text style={styles.emptyTxt}>No completed deliveries yet.</Text>
            </View>
          ) : (
            completed.map((o) => (
              <View key={o.id} style={[styles.rowCard, SHADOW.card]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>
                    {o.orderNumber} • {o.deliveryAddress.villageName || 'Village'}
                  </Text>
                  <Text style={styles.rowMeta}>
                    COD ₹{o.codToCollectRupees} • {o.driverSettledToAdmin ? 'Cash Deposited' : 'Cash Pending Deposit'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.rowEarn, { color: rTheme.primaryDark }]}>+₹{o.driverPayoutRupees}</Text>
                  <Text style={[styles.rowState, { color: o.driverPayoutSettled ? COLORS.emeraldDark : COLORS.amber }]}>
                    {o.driverPayoutSettled ? 'PAID' : 'DUE'}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  headerSub: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 14, gap: 12, paddingBottom: 30 },
  kpiGrid: { flexDirection: 'row', gap: 10 },
  kpiCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 14 },
  kpiLabel: { fontSize: 11, fontWeight: '800', color: COLORS.muted },
  kpiVal: { fontSize: 24, fontWeight: '900', marginTop: 4 },
  infoCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, gap: 4 },
  infoTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  infoBody: { fontSize: 12.5, color: COLORS.muted, lineHeight: 19 },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: COLORS.ink, marginTop: 4 },
  empty: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 26, alignItems: 'center' },
  emptyTxt: { fontSize: 13, color: COLORS.muted },
  rowCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  rowMeta: { fontSize: 11.5, color: COLORS.muted, marginTop: 2 },
  rowEarn: { fontSize: 16, fontWeight: '900', color: COLORS.emeraldDark },
  rowState: { fontSize: 10, fontWeight: '900', marginTop: 1 },
});
