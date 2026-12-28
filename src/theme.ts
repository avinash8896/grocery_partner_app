import { BrandingConfig } from './types';
import { BRAND_NAME } from './config';

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_BRANDING: BrandingConfig = {
  brandName: BRAND_NAME || 'GramBasket',
  tagline: 'Delivery Partner App',
  logoUrl: '',
  logoThumbUrl: '',
  primaryColor: '#059669',
  foodColor: '#EA580C',
  riderHeaderColor: '#0F172A',
};

function sanitizeHex(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  const t = value.trim();
  return HEX_REGEX.test(t) ? t : fallback;
}

function hexToRgb(hex: string) {
  const c = sanitizeHex(hex, '#0F172A').slice(1);
  return {
    r: parseInt(c.slice(0, 2), 16),
    g: parseInt(c.slice(2, 4), 16),
    b: parseInt(c.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number) {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function mixHex(a: string, b: string, weightB: number) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const wA = 1 - weightB;
  return rgbToHex(ca.r * wA + cb.r * weightB, ca.g * wA + cb.g * weightB, ca.b * wA + cb.b * weightB);
}

function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function getOnColor(bgHex: string) {
  const l = luminance(bgHex);
  const whiteRatio = 1.05 / (l + 0.05);
  const darkRatio = (l + 0.05) / (luminance('#0F172A') + 0.05);
  return whiteRatio >= darkRatio ? '#FFFFFF' : '#0F172A';
}

export function getRiderTheme(branding?: BrandingConfig | null) {
  const merged = { ...DEFAULT_BRANDING, ...(branding || {}) };
  const headerBg = sanitizeHex(merged.riderHeaderColor, DEFAULT_BRANDING.riderHeaderColor);
  const primary = sanitizeHex(merged.primaryColor, DEFAULT_BRANDING.primaryColor);
  const food = sanitizeHex(merged.foodColor, DEFAULT_BRANDING.foodColor);
  return {
    headerBg,
    onHeader: getOnColor(headerBg),
    headerMuted: getOnColor(headerBg) === '#FFFFFF' ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.72)',
    primary,
    primaryDark: mixHex(primary, '#000000', 0.2),
    primarySoft: mixHex(primary, '#FFFFFF', 0.9),
    primaryBorder: mixHex(primary, '#FFFFFF', 0.7),
    onPrimary: getOnColor(primary),
    food,
    onFood: getOnColor(food),
  };
}

export const COLORS = {
  navy: '#0F172A',
  navyLight: '#1E293B',
  bg: '#F1F5F9',
  card: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  line: '#E2E8F0',
  emerald: '#10B981',
  emeraldDark: '#059669',
  emeraldSoft: '#ECFDF5',
  amber: '#D97706',
  amberSoft: '#FFFBEB',
  sky: '#0284C7',
  skySoft: '#E0F2FE',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  orange: '#EA580C',
};

export const SHADOW = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
};
