export type ShoeCategory = 'all' | 'road' | 'trail' | 'recovery';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'weight-asc';

export type SizeUnit = 'US' | 'EU' | 'UK';

export type PaymentMethod = 'card' | 'cod';

export interface ColorwayMaterialPalette {
  id: string;
  name: string;
  shortName: string;
  swatchHex: string;
  swatchSecondaryHex: string;
  upper: string;
  mudguard: string;
  cage: string;
  heelCounter: string;
  pullTab: string;
  midsole: string;
  outsole: string;
  airPod: string;
  plate: string;
  laces: string;
  insole: string;
  collar: string;
  eyelet: string;
}

export interface ProductSpec {
  weightGrams: number;
  dropMm: number;
  stackHeelMm: number;
  surface: string;
  upperMaterial: string;
  cushioning: string;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<ShoeCategory, 'all'>;
  categoryLabel: string;
  releaseTag: string;
  price: number;
  summary: string;
  description: string;
  imageUrl: string;
  mirrorImage?: boolean;
  defaultColorwayId: string;
  availableColorways: string[];
  specs: ProductSpec;
  availableUsSizes: number[];
  limitedRun?: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  imageUrl: string;
  mirrorImage?: boolean;
  colorwayId: string;
  colorwayName: string;
  colorwaySwatchHex: string;
  usSize: number;
  price: number;
  quantity: number;
}

export interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
}

export interface CheckoutValidationErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
}

export interface OrderReceipt {
  orderNumber: string;
  placedAt: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  customer: CheckoutFormData;
}

export interface AnatomyCallout {
  id: string;
  layerIndex: number;
  label: string;
  title: string;
  detail: string;
  metric: string;
}

export interface SizeRow {
  us: number;
  eu: number;
  uk: number;
  cm: number;
}
