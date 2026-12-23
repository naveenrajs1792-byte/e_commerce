import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/catalog';
import {
  addItemToCart,
  calculateCartTotals,
  filterAndSortProducts,
  formatShoeSize,
  isCheckoutValid,
  recommendSizeByCm,
  removeCartItem,
  updateCartItemQuantity,
  validateCheckoutForm,
} from './store';

test('cart add, quantity update, and removal calculate totals accurately', () => {
  let cart = addItemToCart([], {
    productId: 'solen-drift',
    productName: 'Solen Drift',
    imageUrl: '/img.jpg',
    colorwayId: 'sand-gum',
    colorwayName: 'Sand / Gum',
    colorwaySwatchHex: '#DDD4C5',
    usSize: 9,
    price: 155,
    quantity: 1,
  });

  assert.equal(cart.length, 1);
  let totals = calculateCartTotals(cart);
  assert.equal(totals.subtotal, 155);
  assert.equal(totals.shipping, 14);
  assert.equal(totals.total, 169);
  assert.equal(totals.amountUntilFreeShipping, 25);

  cart = updateCartItemQuantity(cart, cart[0].id, 2);
  totals = calculateCartTotals(cart);
  assert.equal(totals.subtotal, 310);
  assert.equal(totals.shipping, 0);
  assert.equal(totals.total, 310);

  cart = removeCartItem(cart, cart[0].id);
  assert.equal(cart.length, 0);
  assert.equal(calculateCartTotals(cart).total, 0);
});

test('filterAndSortProducts filters by category and sorts by price and weight', () => {
  const trailOnly = filterAndSortProducts(PRODUCTS, 'trail', 'featured');
  assert.equal(trailOnly.length, 1);
  assert.equal(trailOnly[0].id, 'solen-ridge');

  const byPriceAsc = filterAndSortProducts(PRODUCTS, 'all', 'price-asc');
  assert.equal(byPriceAsc[0].id, 'solen-drift');
  assert.equal(byPriceAsc[byPriceAsc.length - 1].id, 'solen-tempo');

  const byWeight = filterAndSortProducts(PRODUCTS, 'all', 'weight-asc');
  assert.equal(byWeight[0].id, 'solen-drift');
});

test('size conversion and foot-length recommender return expected entries', () => {
  assert.equal(formatShoeSize(9, 'US'), 'US 9');
  assert.equal(formatShoeSize(9, 'EU'), 'EU 42.5');
  assert.equal(formatShoeSize(9, 'UK'), 'UK 8');

  const rec = recommendSizeByCm(27.0);
  assert.ok(rec);
  assert.equal(rec.us, 9.5);
  assert.equal(recommendSizeByCm(10), null);
});

test('validateCheckoutForm rejects empty fields and accepts valid input', () => {
  const invalidErrors = validateCheckoutForm({
    fullName: '',
    email: 'bad',
    phone: '123',
    address: 'a',
    city: '',
    postalCode: '',
    paymentMethod: 'card',
  });
  assert.equal(isCheckoutValid(invalidErrors), false);
  assert.ok(invalidErrors.fullName);
  assert.ok(invalidErrors.email);
  assert.ok(invalidErrors.phone);
  assert.ok(invalidErrors.address);

  const validErrors = validateCheckoutForm({
    fullName: 'Maya Chen',
    email: 'maya@example.com',
    phone: '+1 415 555 0192',
    address: '418 Valencia St',
    city: 'San Francisco',
    postalCode: '94103',
    paymentMethod: 'cod',
  });
  assert.equal(isCheckoutValid(validErrors), true);
});
