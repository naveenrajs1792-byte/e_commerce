import {
  FREE_SHIPPING_THRESHOLD,
  SIZE_CHART,
  STANDARD_SHIPPING_COST,
} from '../data/catalog';
import type {
  CartItem,
  CheckoutFormData,
  CheckoutValidationErrors,
  Product,
  ShoeCategory,
  SizeRow,
  SizeUnit,
  SortOption,
} from '../types/footwear';

export function buildCartItemId(productId: string, colorwayId: string, usSize: number): string {
  return `${productId}__${colorwayId}__${usSize}`;
}

export function addItemToCart(cart: CartItem[], incoming: Omit<CartItem, 'id'>): CartItem[] {
  const id = buildCartItemId(incoming.productId, incoming.colorwayId, incoming.usSize);
  const existing = cart.find((item) => item.id === id);
  if (existing) {
    return cart.map((item) =>
      item.id === id ? { ...item, quantity: Math.min(10, item.quantity + incoming.quantity) } : item,
    );
  }
  return [...cart, { ...incoming, id, quantity: Math.max(1, Math.min(10, incoming.quantity)) }];
}

export function updateCartItemQuantity(cart: CartItem[], itemId: string, nextQty: number): CartItem[] {
  if (nextQty <= 0) {
    return cart.filter((item) => item.id !== itemId);
  }
  const clamped = Math.min(10, Math.round(nextQty));
  return cart.map((item) => (item.id === itemId ? { ...item, quantity: clamped } : item));
}

export function removeCartItem(cart: CartItem[], itemId: string): CartItem[] {
  return cart.filter((item) => item.id !== itemId);
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  amountUntilFreeShipping: number;
  freeShippingProgress: number;
}

export function calculateCartTotals(cart: CartItem[]): CartTotals {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const qualifiesFree = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = qualifiesFree ? 0 : STANDARD_SHIPPING_COST;
  const amountUntilFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD);

  return {
    itemCount,
    subtotal,
    shipping,
    total: subtotal + shipping,
    amountUntilFreeShipping,
    freeShippingProgress,
  };
}

export function filterAndSortProducts(
  products: Product[],
  category: ShoeCategory,
  sort: SortOption,
): Product[] {
  const filtered = category === 'all' ? [...products] : products.filter((p) => p.category === category);

  switch (sort) {
    case 'price-asc':
      return filtered.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return filtered.sort((a, b) => b.price - a.price);
    case 'weight-asc':
      return filtered.sort((a, b) => a.specs.weightGrams - b.specs.weightGrams);
    case 'featured':
    default:
      return filtered;
  }
}

export function formatShoeSize(usSize: number, unit: SizeUnit): string {
  const row = SIZE_CHART.find((s) => s.us === usSize);
  if (!row) {
    return `${unit} ${usSize}`;
  }
  if (unit === 'EU') return `EU ${row.eu}`;
  if (unit === 'UK') return `UK ${row.uk}`;
  return `US ${row.us}`;
}

export function recommendSizeByCm(footLengthCm: number): SizeRow | null {
  if (!Number.isFinite(footLengthCm) || footLengthCm < 23 || footLengthCm > 33) {
    return null;
  }
  // Recommended shoe length gives ~0.5cm toe clearance over bare foot length
  const targetCm = footLengthCm + 0.5;
  const match = SIZE_CHART.find((row) => row.cm >= targetCm);
  return match ?? SIZE_CHART[SIZE_CHART.length - 1];
}

export function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function validateCheckoutForm(data: CheckoutFormData): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};
  if (data.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name.';
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  const digits = data.phone.replace(/\D/g, '');
  if (digits.length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (data.address.trim().length < 5) {
    errors.address = 'Enter a complete street address.';
  }
  if (data.city.trim().length < 2) {
    errors.city = 'Enter your city.';
  }
  if (data.postalCode.trim().length < 3) {
    errors.postalCode = 'Enter a valid postal code.';
  }
  return errors;
}

export function isCheckoutValid(errors: CheckoutValidationErrors): boolean {
  return Object.keys(errors).length === 0;
}

export function generateOrderNumber(seedMs: number): string {
  const suffix = String(Math.abs(Math.floor(seedMs)) % 9000 + 1000);
  return `SLN-${suffix}`;
}
