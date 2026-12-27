export interface BrandingConfig {
  brandName: string;
  tagline: string;
  logoUrl: string;
  logoThumbUrl: string;
  primaryColor: string;
  foodColor: string;
  riderHeaderColor: string;
  scope?: 'platform' | 'zone';
  isCustom?: boolean;
  brandSlug?: string;
  zoneName?: string | null;
}

export interface RiderUser {
  id: string;
  name: string;
  phone: string;
  role: string;
  branding?: BrandingConfig;
  zone: {
    id: string;
    zoneName: string;
    blockOrTehsil: string;
    radiusKm: number;
    adminName: string;
    adminPhone: string;
  } | null;
  driver: {
    id: string;
    fullName: string;
    phone: string;
    villageName: string;
    vehicleType: string;
    vehicleNumber: string;
    availability: 'ONLINE' | 'OFFLINE' | 'ON_DELIVERY';
    cashInHandRupees: number;
    totalEarnedRupees: number;
    totalDeliveries: number;
  } | null;
}

export interface RiderDashboard {
  branding?: BrandingConfig;
  driver: NonNullable<RiderUser['driver']>;
  activeCount: number;
  today: {
    deliveries: number;
    earnedRupees: number;
    codCollectedRupees: number;
  };
  zone: {
    zoneName: string;
    adminName: string;
    adminPhone: string;
  } | null;
}

export interface RiderOrder {
  id: string;
  orderNumber: string;
  vertical: 'GROCERY' | 'FOOD';
  status: string;
  batchCode: string;
  vendor: {
    shopName: string;
    phone: string;
    exactLocation: string;
    villageName: string;
    googleMapsUrl: string;
  };
  customer: {
    name: string;
    phone: string;
    altPhone?: string;
  };
  deliveryAddress: {
    villageName: string;
    landmark: string;
    exactLocation: string;
    googleMapsUrl: string;
    distanceFromHubKm: number;
  };
  itemCount: number;
  items: { name: string; qty: number; unit: string }[];
  codToCollectRupees: number;
  driverPayoutRupees: number;
  cashChangeNeeded: string;
  paymentStatus: string;
  driverSettledToAdmin: boolean;
  driverPayoutSettled: boolean;
  createdAt: string;
  deliveredAt: string | null;
}
