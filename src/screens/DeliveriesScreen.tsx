import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiRequest } from '../services/api';
import { openPhoneCall, openSafeUrl } from '../utils/linking';
import { useBranding } from '../context/BrandingContext';
import { COLORS, SHADOW, getRiderTheme } from '../theme';
import { RiderDashboard, RiderOrder } from '../types';
import { BikeIcon, CheckIcon, MapPinIcon, PhoneIcon } from '../components/Icons';

export function DeliveriesScreen({ refreshSignal }: { refreshSignal: number }) {
  const { branding, setBranding } = useBranding();
  const rTheme = getRiderTheme(branding);
  const logoSrc = branding.logoThumbUrl || branding.logoUrl;
  const [dashboard, setDashboard] = useState<RiderDashboard | null>(null);
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [otpOrder, setOtpOrder] = useState<RiderOrder | null>(null);
  const submittingOtpRef = useRef(false);
  const advancingRef = useRef(false);
  const [otpValue, setOtpValue] = useState('');
  const [submittingOtp, setSubmittingOtp] = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');
    try {
      const [dRes, oRes] = await Promise.all([
        apiRequest('/driver-app/dashboard'),
        apiRequest('/driver-app/orders?tab=active'),
      ]);
      setDashboard(dRes.data);
      if (dRes.data?.branding) setBranding(dRes.data.branding);
      setOrders(oRes.data || []);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load deliveries.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setBranding]);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshSignal]);

  const toggleOnline = async () => {
    if (!dashboard || togglingOnline) return;
    if (dashboard.driver.availability === 'ON_DELIVERY') {
      Alert.alert('Active Delivery', 'Complete your active deliveries before going offline.');
      return;
    }
    setTogglingOnline(true);
    const isOnline = dashboard.driver.availability !== 'OFFLINE';
    const next = isOnline ? 'OFFLINE' : 'ONLINE';
    try {
      const res = await apiRequest('/driver-app/availability', {
        method: 'PATCH',
        body: { availability: next },
      });
      Alert.alert('Status Updated', res.message);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Cannot Change Status', err.message);
    } finally {
      setTogglingOnline(false);
    }
  };

  const advanceStatus = async (order: RiderOrder, nextStatus: 'PICKED_UP' | 'OUT_FOR_DELIVERY') => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    setBusyId(order.id);
    try {
      const res = await apiRequest(`/driver-app/orders/${order.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      Alert.alert('Updated', res.message);
      loadAll(true);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      advancingRef.current = false;
      setBusyId(null);
    }
  };

  const verifyOtpAndDeliver = async () => {
    if (submittingOtpRef.current) return;
    if (!otpOrder || !/^\d{4}$/.test(otpValue)) {
      Alert.alert('Enter 4-digit OTP', 'Ask the customer for their 4-digit delivery OTP.');
      return;
    }
    submittingOtpRef.current = true;
    setSubmittingOtp(true);
    try {
      const res = await apiRequest(`/driver-app/orders/${otpOrder.id}/status`, {
        method: 'PATCH',
        body: { status: 'DELIVERED', otp: otpValue },
      });
      setOtpOrder(null);
      setOtpValue('');
      Alert.alert('Delivered! 🎉', res.message);
      loadAll(true);
    } catch (err: any) {
      const msg = String(err?.message || 'Could not complete delivery.');
      const lower = msg.toLowerCase();
      const title = lower.includes('timeout') || lower.includes('network')
        ? 'Connection Issue'
        : lower.includes('locked') || lower.includes('too many')
          ? 'OTP Locked'
          : lower.includes('not found') || lower.includes('changed')
            ? 'Order Updated'
            : lower.includes('otp')
              ? 'Wrong OTP'
              : 'Delivery Failed';
      Alert.alert(title, msg);
      if (lower.includes('not found') || lower.includes('changed')) {
        setOtpOrder(null);
        setOtpValue('');
        loadAll(true);
      }
    } finally {
      submittingOtpRef.current = false;
      setSubmittingOtp(false);
    }
  };

  const avail = dashboard?.driver.availability || 'OFFLINE';
  const online = avail !== 'OFFLINE';

  return (
    <View style={styles.root}>
      {/* High-Contrast Dynamic Brand Header */}
      <View style={[styles.header, { backgroundColor: rTheme.headerBg }]}>
        <View style={styles.headerTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            {logoSrc ? (
              <View style={styles.headerLogo}>
                <Image source={{ uri: logoSrc }} style={styles.headerLogoImg} resizeMode="contain" />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={[styles.greeting, { color: rTheme.onHeader }]} numberOfLines={1}>
                {dashboard?.driver.fullName || 'Rider'}
              </Text>
              <Text style={[styles.zoneTxt, { color: rTheme.headerMuted }]} numberOfLines={1}>
                {branding.brandName} • {dashboard?.zone?.zoneName || 'Zone'}
              </Text>
            </View>
          </View>

          <Pressable
            disabled={togglingOnline || !dashboard}
            onPress={toggleOnline}
            style={[
              styles.statusPill,
              { backgroundColor: online ? rTheme.primary : '#475569' },
              (togglingOnline || !dashboard) && { opacity: 0.65 },
            ]}
          >
            <View style={[styles.statusDot, { backgroundColor: online ? rTheme.onPrimary : '#CBD5E1' }]} />
            <Text style={[styles.statusTxt, { color: online ? rTheme.onPrimary : '#FFFFFF' }]}>
              {avail.replaceAll('_', ' ')}
            </Text>
          </Pressable>
        </View>

        {/* Top 2 Summary Cards */}
        <View style={styles.statRow}>
          <View style={styles.statCardAmber}>
            <Text style={styles.statLabelAmber}>CASH TO DEPOSIT (ADMIN)</Text>
            <Text style={styles.statValAmber}>₹{dashboard?.driver.cashInHandRupees ?? 0}</Text>
          </View>
          <View style={styles.statCardGreen}>
            <Text style={styles.statLabelGreen}>TODAY&apos;S EARNINGS</Text>
            <Text style={styles.statValGreen}>
              ₹{dashboard?.today.earnedRupees ?? 0} ({dashboard?.today.deliveries ?? 0})
            </Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={rTheme.primaryDark} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />}
        >
          <Text style={styles.sectionTitle}>Assigned Deliveries ({orders.length})</Text>

          {loadError ? (
            <View style={[styles.errBanner, SHADOW.card]}>
              <Text style={styles.errBannerText}>{loadError}</Text>
              <Pressable
                onPress={() => loadAll(true)}
                style={[styles.retryBtn, { backgroundColor: rTheme.primary }]}
              >
                <Text style={[styles.retryBtnText, { color: rTheme.onPrimary }]}>Retry</Text>
              </Pressable>
            </View>
          ) : null}

          {orders.length === 0 && !loadError ? (
            <View style={[styles.emptyCard, SHADOW.card]}>
              <BikeIcon size={40} color={online ? COLORS.emeraldDark : '#94A3B8'} />
              <Text style={styles.emptyTitle}>
                {online ? 'Waiting for new orders...' : 'You are currently Offline'}
              </Text>
              <Text style={styles.emptySub}>
                {online
                  ? 'Stay online! When your Block Admin or Vendor assigns a trip, it will appear right here.'
                  : 'Tap the status button above to go ONLINE and receive deliveries.'}
              </Text>
            </View>
          ) : (
            orders.map((order) => {
              const isBusy = busyId === order.id;
              return (
                <View key={order.id} style={[styles.orderCard, SHADOW.card]}>
                  {/* Top Bar */}
                  <View style={styles.orderTop}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={styles.orderNum}>{order.orderNumber}</Text>
                      <View
                        style={[
                          styles.tag,
                          { backgroundColor: order.vertical === 'FOOD' ? '#FFEDD5' : '#D1FAE5' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagTxt,
                            { color: order.vertical === 'FOOD' ? '#C2410C' : '#047857' },
                          ]}
                        >
                          {order.vertical}
                        </Text>
                      </View>
                      {order.batchCode ? (
                        <View style={[styles.tag, { backgroundColor: '#EDE9FE' }]}>
                          <Text style={[styles.tagTxt, { color: '#6D28D9' }]}>
                            Batch: {order.batchCode}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.payoutTag}>Earn ₹{order.driverPayoutRupees}</Text>
                  </View>

                  {/* Big COD Collect Strip */}
                  <View style={styles.codStrip}>
                    <View>
                      <Text style={styles.codLabel}>COLLECT CASH (COD)</Text>
                      <Text style={styles.codAmt}>₹{order.codToCollectRupees}</Text>
                    </View>
                    {order.cashChangeNeeded ? (
                      <View style={styles.changeWarn}>
                        <Text style={styles.changeWarnTxt}>⚠ {order.cashChangeNeeded}</Text>
                      </View>
                    ) : (
                      <Text style={styles.itemsCount}>{order.itemCount} items</Text>
                    )}
                  </View>

                  {/* Pickup */}
                  <View style={styles.stopBox}>
                    <Text style={styles.stopLabel}>1. PICKUP STORE</Text>
                    <Text style={styles.stopName}>{order.vendor.shopName}</Text>
                    <Text style={styles.stopAddr}>
                      {order.vendor.villageName ? `${order.vendor.villageName} • ` : ''}
                      {order.vendor.exactLocation}
                    </Text>
                    <View style={styles.stopBtns}>
                      <Pressable
                        onPress={() => openPhoneCall(order.vendor.phone)}
                        style={styles.miniBtn}
                      >
                        <PhoneIcon size={14} color={COLORS.sky} />
                        <Text style={styles.miniBtnTxt}>Call Shop</Text>
                      </Pressable>
                      {order.vendor.googleMapsUrl ? (
                        <Pressable
                          onPress={() => openSafeUrl(order.vendor.googleMapsUrl)}
                          style={styles.miniBtn}
                        >
                          <MapPinIcon size={14} color={COLORS.emeraldDark} />
                          <Text style={[styles.miniBtnTxt, { color: COLORS.emeraldDark }]}>Map</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>

                  {/* Drop */}
                  <View style={styles.stopBox}>
                    <Text style={styles.stopLabel}>2. DELIVER TO CUSTOMER ({order.deliveryAddress.distanceFromHubKm} km)</Text>
                    <Text style={styles.stopName}>
                      {order.customer.name} • {order.customer.phone}
                    </Text>
                    <Text style={styles.stopAddr}>
                      {order.deliveryAddress.villageName ? `${order.deliveryAddress.villageName} — ` : ''}
                      {order.deliveryAddress.landmark ? `${order.deliveryAddress.landmark}, ` : ''}
                      {order.deliveryAddress.exactLocation}
                    </Text>
                    <View style={styles.stopBtns}>
                      <Pressable
                        onPress={() => openPhoneCall(order.customer.phone)}
                        style={styles.miniBtn}
                      >
                        <PhoneIcon size={14} color={COLORS.sky} />
                        <Text style={styles.miniBtnTxt}>Call Customer</Text>
                      </Pressable>
                      {order.deliveryAddress.googleMapsUrl ? (
                        <Pressable
                          onPress={() => openSafeUrl(order.deliveryAddress.googleMapsUrl)}
                          style={styles.miniBtn}
                        >
                          <MapPinIcon size={14} color={COLORS.emeraldDark} />
                          <Text style={[styles.miniBtnTxt, { color: COLORS.emeraldDark }]}>Navigate</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>

                  {/* Single Big Primary Action Button */}
                  {order.status === 'DRIVER_ASSIGNED' ? (
                    <Pressable
                      disabled={isBusy}
                      onPress={() => advanceStatus(order, 'PICKED_UP')}
                      style={[styles.ctaBtn, { backgroundColor: '#2563EB' }]}
                    >
                      {isBusy ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.ctaTxt}>MARK PICKED UP</Text>
                      )}
                    </Pressable>
                  ) : order.status === 'PICKED_UP' ? (
                    <Pressable
                      disabled={isBusy}
                      onPress={() => advanceStatus(order, 'OUT_FOR_DELIVERY')}
                      style={[styles.ctaBtn, { backgroundColor: COLORS.orange }]}
                    >
                      {isBusy ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.ctaTxt}>START DELIVERY (ON THE WAY)</Text>
                      )}
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        setOtpOrder(order);
                        setOtpValue('');
                      }}
                      style={[styles.ctaBtn, { backgroundColor: rTheme.primary }]}
                    >
                      <CheckIcon size={18} color={rTheme.onPrimary} />
                      <Text style={[styles.ctaTxt, { color: rTheme.onPrimary }]}>
                        COLLECT ₹{order.codToCollectRupees} &amp; VERIFY OTP
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* 4-Digit OTP Verification Modal */}
      <Modal
        visible={Boolean(otpOrder)}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!submittingOtp) {
            setOtpOrder(null);
            setOtpValue('');
          }
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <Pressable
            style={styles.backdrop}
            onPress={() => {
              if (!submittingOtp) {
                setOtpOrder(null);
                setOtpValue('');
              }
            }}
          >
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <Text style={styles.modalTitle}>Complete Delivery</Text>
              <Text style={styles.modalSub}>
                Collect <Text style={{ fontWeight: '900' }}>₹{otpOrder?.codToCollectRupees}</Text> cash from{' '}
                {otpOrder?.customer.name}, then enter their 4-digit OTP.
              </Text>

              <TextInput
                value={otpValue}
                onChangeText={(t) => setOtpValue(t.replace(/\D/g, '').slice(0, 4))}
                placeholder="0000"
                placeholderTextColor="#CBD5E1"
                keyboardType="number-pad"
                maxLength={4}
                autoFocus
                style={[
                  styles.otpInput,
                  { borderColor: rTheme.primary, backgroundColor: rTheme.primarySoft },
                ]}
              />

              <Pressable
                disabled={submittingOtp}
                onPress={verifyOtpAndDeliver}
                style={[styles.ctaBtn, { backgroundColor: rTheme.primary }]}
              >
                {submittingOtp ? (
                  <ActivityIndicator color={rTheme.onPrimary} />
                ) : (
                  <Text style={[styles.ctaTxt, { color: rTheme.onPrimary }]}>CONFIRM CASH &amp; DELIVER</Text>
                )}
              </Pressable>
              <Pressable
                disabled={submittingOtp}
                onPress={() => {
                  setOtpOrder(null);
                  setOtpValue('');
                }}
                style={styles.cancelModalBtn}
              >
                <Text style={styles.cancelModalTxt}>Cancel</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerLogo: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogoImg: { width: '100%', height: '100%' },
  greeting: { fontSize: 19, fontWeight: '900', color: '#FFFFFF' },
  zoneTxt: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusTxt: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  statRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  statCardAmber: {
    flex: 1,
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    borderRadius: 14,
    padding: 11,
  },
  statLabelAmber: { fontSize: 9.5, fontWeight: '800', color: '#FCD34D' },
  statValAmber: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginTop: 2 },
  statCardGreen: {
    flex: 1,
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 14,
    padding: 11,
  },
  statLabelGreen: { fontSize: 9.5, fontWeight: '800', color: '#6EE7B7' },
  statValGreen: { fontSize: 18, fontWeight: '900', color: '#FFFFFF', marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 14, gap: 12, paddingBottom: 30 },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: COLORS.ink, marginHorizontal: 2 },
  errBanner: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errBannerText: { flex: 1, fontSize: 13, fontWeight: '600', color: COLORS.danger },
  retryBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  retryBtnText: { fontSize: 12.5, fontWeight: '800' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: 'center', lineHeight: 19 },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 15,
    gap: 11,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNum: { fontSize: 15, fontWeight: '900', color: COLORS.ink },
  tag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  tagTxt: { fontSize: 10, fontWeight: '800' },
  payoutTag: { fontSize: 12, fontWeight: '800', color: COLORS.emeraldDark },
  codStrip: {
    backgroundColor: COLORS.amberSoft,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  codLabel: { fontSize: 10, fontWeight: '800', color: '#92400E' },
  codAmt: { fontSize: 24, fontWeight: '900', color: '#78350F' },
  itemsCount: { fontSize: 12, fontWeight: '700', color: '#92400E' },
  changeWarn: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    maxWidth: 170,
  },
  changeWarnTxt: { fontSize: 11, fontWeight: '800', color: '#92400E' },
  stopBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    gap: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stopLabel: { fontSize: 10, fontWeight: '800', color: COLORS.muted },
  stopName: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  stopAddr: { fontSize: 12.5, color: '#334155', lineHeight: 17 },
  stopBtns: { flexDirection: 'row', gap: 8, marginTop: 6 },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  miniBtnTxt: { fontSize: 12, fontWeight: '700', color: COLORS.sky },
  ctaBtn: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaTxt: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '900', letterSpacing: 0.3 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    gap: 12,
  },
  modalTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  modalSub: { fontSize: 13.5, color: COLORS.muted, lineHeight: 19 },
  otpInput: {
    minHeight: 62,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.emeraldDark,
    backgroundColor: COLORS.emeraldSoft,
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 14,
    color: COLORS.ink,
    marginVertical: 6,
  },
  cancelModalBtn: { paddingVertical: 12, alignItems: 'center' },
  cancelModalTxt: { fontSize: 14, fontWeight: '700', color: COLORS.muted },
});
