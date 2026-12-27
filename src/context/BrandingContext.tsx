import React, { createContext, useContext } from 'react';
import { DEFAULT_BRANDING } from '../theme';
import { BrandingConfig } from '../types';

interface BrandingContextValue {
  branding: BrandingConfig;
  setBranding: (next: BrandingConfig) => void;
}

const BrandingContext = createContext<BrandingContextValue>({
  branding: DEFAULT_BRANDING,
  setBranding: () => {},
});

export function BrandingProvider({
  value,
  children,
}: {
  value: BrandingContextValue;
  children: React.ReactNode;
}) {
  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

export function useBranding() {
  return useContext(BrandingContext);
}
