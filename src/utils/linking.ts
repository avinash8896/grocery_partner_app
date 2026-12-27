import { Alert, Linking } from 'react-native';

export async function openSafeUrl(rawUrl: string | undefined) {
  if (!rawUrl || typeof rawUrl !== 'string') return;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    Alert.alert('Invalid Link', 'This map link is not valid.');
    return;
  }
  try {
    await Linking.openURL(trimmed);
  } catch {
    Alert.alert('Could Not Open Link', 'Install a browser or Google Maps to open this link.');
  }
}

export async function openPhoneCall(rawPhone: string | undefined) {
  const digits = String(rawPhone || '').replace(/[^\d+]/g, '');
  if (!digits) return;
  try {
    await Linking.openURL(`tel:${digits}`);
  } catch {
    Alert.alert('Call Failed', `Please dial ${digits} manually.`);
  }
}
