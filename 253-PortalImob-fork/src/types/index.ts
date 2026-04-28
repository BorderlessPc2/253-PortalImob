export interface Property {
  id: string;
  title: string;
  price: number;
  priceType: 'venda' | 'aluguel' | 'temporada';
  propertyType?: 'casa' | 'apartamento' | 'comercial';
  petsAllowed?: boolean;
  location: {
    city: string;
    neighborhood: string;
    address: string;
    coordinates: {
      latitude: number;
      longitude: number;
    };
  };
  bedrooms: number;
  bathrooms: number;
  parkingSpaces: number;
  area: number;
  images: string[];
  description: string;
  amenities: string[];
  furnished: boolean;
  condominium: {
    name: string;
    value: number;
  };
  contact: {
    name: string;
    phone: string;
    email: string;
    whatsapp: string;
  };
  featured?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FilterOptions {
  type?: 'venda' | 'aluguel' | 'temporada';

  propertyType?: 'casa' | 'apartamento' | 'comercial';

  petsAllowed?: boolean;

  priceRange?: {
    min: number;
    max: number;
  };

  location?: {
    city?: string;
    neighborhood?: string;
  };

  bedrooms?: number;
  parkingSpaces?: number;
  furnished?: boolean;
  condominiumMax?: number;

  areaRange?: {
    min: number;
    max: number;
  };
}

export interface FavoriteProperty {
  id: string;
  propertyId: string;
  userId: string;
  createdAt: Date;
}

export interface RecentProperty {
  id: string;
  propertyId: string;
  userId: string;
  viewedAt: Date;
}

export interface SavedSearch {
  id: string;
  userId: string;
  name: string;
  filters: FilterOptions;
  createdAt: Date;
}

export interface Advertiser {
  id: string;
  userId: string;
  type: 'corretor' | 'imobiliaria' | 'incorporadora';
  name: string;
  email: string;
  phone: string;
  cpfCnpj: string;
  creci?: string;
  companyName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Advertisement {
  id: string;
  advertiserId: string;
  title: string;
  description: string;
  price: number;
  priceType: 'venda' | 'aluguel' | 'temporada';
  location: {
    city: string;
    neighborhood: string;
    address: string;
    coordinates: {
      latitude: number;
      longitude: number;
    };
  };
  bedrooms: number;
  bathrooms: number;
  parkingSpaces: number;
  area: number;
  images: string[];
  amenities: string[];
  furnished: boolean;
  condominium: {
    name: string;
    value: number;
  };
  contact: {
    name: string;
    phone: string;
    email: string;
    whatsapp: string;
  };
  status: 'draft' | 'pending' | 'active' | 'paused' | 'expired';
  featured: boolean;
  promotionalOffer?: {
    isEligible: boolean;
    freeDaysRemaining: number;
    expiresAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface PromotionalOffer {
  id: string;
  advertiserId: string;
  isActive: boolean;
  freeDaysRemaining: number;
  totalFreeDays: number;
  expiresAt: Date;
  createdAt: Date;
}

export type UserRole =
  | 'admin'
  | 'basico'
  | 'premium'
  | 'cliente'
  | 'impulsionar'
  | 'comercial';

export interface User {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface NotificationProfile {
  id: string;
  userId: string;
  name: string;
  priceType?: 'venda' | 'aluguel' | 'temporada';
  priceRange?: {
    min?: number;
    max?: number;
  };
  location?: {
    city?: string;
    neighborhood?: string;
  };
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  areaRange?: {
    min?: number;
    max?: number;
  };
  furnished?: boolean;
  condominiumMax?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  propertyId: string;
  property: Property;
  profileId: string;
  profileName: string;
  read: boolean;
  createdAt: Date;
}

export type PaymentPeriod = 'monthly' | 'yearly';
export type PaymentMethod = 'pix' | 'credit_card' | 'debit_card';
export type PaymentStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'refunded';

export interface Subscription {
  id: string;
  userId: string;
  planId: 'basic' | 'impulsionar' | 'comercial';
  period: PaymentPeriod;
  price: number;
  paymentId?: string;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  userId: string;
  subscriptionId: string;
  planId: 'basic' | 'impulsionar' | 'comercial';
  period: PaymentPeriod;
  amount: number;
  paymentMethod?: PaymentMethod;
  status: PaymentStatus;
  description: string;
  paymentId?: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface PaymentPreference {
  id: string;
  initPoint: string;
  sandboxInitPoint: string;
}

export interface MercadoPagoPreference {
  items: Array<{
    title: string;
    description: string;
    quantity: number;
    unit_price: number;
  }>;
  payer?: {
    name?: string;
    surname?: string;
    email: string;
    phone?: {
      area_code?: string;
      number?: string;
    };
  };
  back_urls?: {
    success?: string;
    failure?: string;
    pending?: string;
  };
  auto_return?: 'approved' | 'all';
  payment_methods?: {
    excluded_payment_types?: Array<{ id: string }>;
    excluded_payment_methods?: Array<{ id: string }>;
    installments?: number;
  };
  notification_url?: string;
  statement_descriptor?: string;
  external_reference?: string;
  expires?: boolean;
  expiration_date_from?: string;
  expiration_date_to?: string;
}
