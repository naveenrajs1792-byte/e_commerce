import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, X, CheckCircle2, ArrowLeft } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD } from '../data/catalog';
import type {
  CartItem,
  CheckoutFormData,
  CheckoutValidationErrors,
  OrderReceipt,
} from '../types/footwear';
import {
  calculateCartTotals,
  formatCurrency,
  generateOrderNumber,
  isCheckoutValid,
  validateCheckoutForm,
} from '../utils/store';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (itemId: string, nextQty: number) => void;
  onRemoveItem: (itemId: string) => void;
  onCompleteOrder: (receipt: OrderReceipt) => void;
  lastReceipt: OrderReceipt | null;
  onClearReceipt: () => void;
}

const EMPTY_FORM: CheckoutFormData = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  paymentMethod: 'card',
};

type DrawerStep = 'bag' | 'checkout' | 'confirmation';

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCompleteOrder,
  lastReceipt,
  onClearReceipt,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [form, setForm] = useState<CheckoutFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});

  const totals = calculateCartTotals(items);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && step === 'confirmation' && !lastReceipt) {
      setStep('bag');
    }
  }, [isOpen, step, lastReceipt]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (step === 'confirmation') {
      setStep('bag');
      onClearReceipt();
    }
    onClose();
  };

  const handleField = (field: keyof CheckoutFormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof CheckoutValidationErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm(form);
    if (!isCheckoutValid(validation)) {
      setErrors(validation);
      return;
    }

    const receipt: OrderReceipt = {
      orderNumber: generateOrderNumber(Date.now()),
      placedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      items: [...items],
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      total: totals.total,
      customer: { ...form },
    };

    onCompleteOrder(receipt);
    setForm(EMPTY_FORM);
    setErrors({});
    setStep('confirmation');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and checkout"
      onClick={handleClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#F4F4F1] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[rgba(20,20,19,0.09)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to shopping bag"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5A5A55] hover:bg-[#EAEAE6] hover:text-[#141413] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <h2 className="display-font text-lg font-semibold text-[#141413]">
              {step === 'bag' && `Shopping Bag (${totals.itemCount})`}
              {step === 'checkout' && 'Checkout'}
              {step === 'confirmation' && 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5A5A55] hover:bg-[#EAEAE6] hover:text-[#141413] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step 1: Bag List */}
        {step === 'bag' && (
          <>
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <p className="display-font text-lg font-medium text-[#141413]">
                  Your bag is empty
                </p>
                <p className="mt-2 max-w-xs text-sm text-[#5A5A55]">
                  Explore the 3D showcase or browse the collection to add a pair.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-6 rounded-md bg-[#141413] px-5 py-2.5 text-xs font-medium text-[#F4F4F1] hover:bg-[#2A2A27] cursor-pointer"
                >
                  Continue Browsing
                </button>
              </div>
            ) : (
              <>
                {/* Free Shipping Meter */}
                <div className="border-b border-[rgba(20,20,19,0.09)] bg-[#EAEAE6] px-6 py-3">
                  <p className="text-xs text-[#141413]">
                    {totals.amountUntilFreeShipping === 0
                      ? `Free express shipping unlocked (orders over ${formatCurrency(FREE_SHIPPING_THRESHOLD)})`
                      : `Add ${formatCurrency(totals.amountUntilFreeShipping)} more for free express shipping`}
                  </p>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[rgba(20,20,19,0.12)]">
                    <div
                      className="h-full bg-[#141413] transition-transform duration-300 origin-left"
                      style={{ transform: `scaleX(${totals.freeShippingProgress})` }}
                    />
                  </div>
                </div>

                {/* Line Items */}
                <div className="flex-1 divide-y divide-[rgba(20,20,19,0.08)] overflow-y-auto px-6">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-4 py-5">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-md bg-[#EAEAE6]">
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.productName}
                          mirror={item.mirrorImage}
                          title={item.productName}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#141413]">
                              {item.productName}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#5A5A55]">
                              {item.colorwayName} · US {item.usSize}
                            </p>
                          </div>
                          <span className="mono-font text-sm font-medium text-[#141413]">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-md border border-[rgba(20,20,19,0.14)] bg-[#FFFFFF]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.productName}`}
                              onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                              className="inline-flex h-7 w-7 items-center justify-center text-[#141413] hover:bg-[#EAEAE6] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span
                              data-testid={`qty-${item.productId}`}
                              className="mono-font w-8 text-center text-xs font-medium text-[#141413]"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.productName}`}
                              onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                              className="inline-flex h-7 w-7 items-center justify-center text-[#141413] hover:bg-[#EAEAE6] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            aria-label={`Remove ${item.productName}`}
                            onClick={() => onRemoveItem(item.id)}
                            className="inline-flex items-center gap-1 text-xs text-[#767670] hover:text-[#C8412B] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary Footer */}
                <div className="border-t border-[rgba(20,20,19,0.09)] bg-[#FFFFFF] px-6 py-5">
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[#5A5A55]">
                      <span>Subtotal</span>
                      <span data-testid="cart-subtotal" className="mono-font text-[#141413]">
                        {formatCurrency(totals.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#5A5A55]">
                      <span>Shipping</span>
                      <span className="mono-font text-[#141413]">
                        {totals.shipping === 0 ? 'Free' : formatCurrency(totals.shipping)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[rgba(20,20,19,0.09)] pt-2 text-sm font-semibold text-[#141413]">
                      <span>Total</span>
                      <span className="mono-font">{formatCurrency(totals.total)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="mt-4 w-full rounded-md bg-[#141413] px-5 py-3 text-sm font-medium text-[#F4F4F1] hover:bg-[#C8412B] transition-colors cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* Step 2: Checkout Form */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} noValidate className="flex flex-1 flex-col overflow-y-auto">
            <div className="flex-1 space-y-4 px-6 py-5">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-medium text-[#141413]">
                  Full Name
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => handleField('fullName', e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                  placeholder="Maya Chen"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#C8412B]">{errors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-email" className="block text-xs font-medium text-[#141413]">
                    Email
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => handleField('email', e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                    placeholder="maya@example.com"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-[#C8412B]">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-medium text-[#141413]">
                    Phone
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleField('phone', e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                    placeholder="+1 415 555 0192"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-[#C8412B]">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="chk-address" className="block text-xs font-medium text-[#141413]">
                  Street Address
                </label>
                <input
                  id="chk-address"
                  type="text"
                  value={form.address}
                  onChange={(e) => handleField('address', e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                  placeholder="418 Valencia St"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-[#C8412B]">{errors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-medium text-[#141413]">
                    City
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    value={form.city}
                    onChange={(e) => handleField('city', e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                    placeholder="San Francisco"
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs text-[#C8412B]">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-postal" className="block text-xs font-medium text-[#141413]">
                    Postal Code
                  </label>
                  <input
                    id="chk-postal"
                    type="text"
                    value={form.postalCode}
                    onChange={(e) => handleField('postalCode', e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                    placeholder="94103"
                  />
                  {errors.postalCode && (
                    <p className="mt-1 text-xs text-[#C8412B]">{errors.postalCode}</p>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <span className="block text-xs font-medium text-[#141413]">Payment Method</span>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleField('paymentMethod', 'card')}
                    aria-pressed={form.paymentMethod === 'card'}
                    className={`rounded-md border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      form.paymentMethod === 'card'
                        ? 'border-[#141413] bg-[#141413] text-[#F4F4F1]'
                        : 'border-[rgba(20,20,19,0.16)] bg-[#FFFFFF] text-[#141413]'
                    }`}
                  >
                    Card (Demo)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleField('paymentMethod', 'cod')}
                    aria-pressed={form.paymentMethod === 'cod'}
                    className={`rounded-md border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      form.paymentMethod === 'cod'
                        ? 'border-[#141413] bg-[#141413] text-[#F4F4F1]'
                        : 'border-[rgba(20,20,19,0.16)] bg-[#FFFFFF] text-[#141413]'
                    }`}
                  >
                    Cash on Delivery
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-[#767670]">
                  Demo storefront checkout — no real payment is charged.
                </p>
              </div>
            </div>

            <div className="border-t border-[rgba(20,20,19,0.09)] bg-[#FFFFFF] px-6 py-5">
              <div className="mb-3 flex justify-between text-sm font-semibold text-[#141413]">
                <span>Total Due</span>
                <span className="mono-font">{formatCurrency(totals.total)}</span>
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-[#141413] px-5 py-3 text-sm font-medium text-[#F4F4F1] hover:bg-[#C8412B] transition-colors cursor-pointer"
              >
                Place Order — {formatCurrency(totals.total)}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Order Confirmation */}
        {step === 'confirmation' && lastReceipt && (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-8">
            <div>
              <CheckCircle2 className="h-9 w-9 text-[#141413]" aria-hidden="true" />
              <h3 className="display-font mt-4 text-2xl font-semibold text-[#141413]">
                Order #{lastReceipt.orderNumber} Confirmed
              </h3>
              <p className="mt-2 text-sm text-[#5A5A55]">
                Preparing shipment for {lastReceipt.customer.fullName}. Confirmation sent to {lastReceipt.customer.email}.
              </p>

              <div className="mt-6 rounded-lg border border-[rgba(20,20,19,0.1)] bg-[#FFFFFF] p-4 text-xs">
                <div className="mb-3 flex justify-between text-[#5A5A55]">
                  <span>Date</span>
                  <span className="text-[#141413]">{lastReceipt.placedAt}</span>
                </div>
                <div className="mb-3 flex justify-between text-[#5A5A55]">
                  <span>Ship to</span>
                  <span className="text-right text-[#141413]">
                    {lastReceipt.customer.address}, {lastReceipt.customer.city} {lastReceipt.customer.postalCode}
                  </span>
                </div>
                <div className="mb-3 flex justify-between text-[#5A5A55]">
                  <span>Payment</span>
                  <span className="text-[#141413]">
                    {lastReceipt.customer.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card (Demo)'}
                  </span>
                </div>

                <div className="divide-y divide-[rgba(20,20,19,0.08)] border-t border-[rgba(20,20,19,0.09)] pt-3">
                  {lastReceipt.items.map((item) => (
                    <div key={item.id} className="flex justify-between py-1.5 text-[#141413]">
                      <span>
                        {item.productName} × {item.quantity} ({item.colorwayName}, US {item.usSize})
                      </span>
                      <span className="mono-font">{formatCurrency(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex justify-between border-t border-[rgba(20,20,19,0.09)] pt-3 text-sm font-semibold text-[#141413]">
                  <span>Total Paid</span>
                  <span className="mono-font">{formatCurrency(lastReceipt.total)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-6 w-full rounded-md bg-[#141413] px-5 py-3 text-sm font-medium text-[#F4F4F1] hover:bg-[#2A2A27] cursor-pointer"
            >
              Return to Store
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
