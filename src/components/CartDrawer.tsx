"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Banknote,
  Minus,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cartConfig, formatINR } from "@/config/cartConfig";
import { DietaryBadge } from "@/components/DietaryBadge";
import {
  normalizePhoneInput,
  validateOptionalPhone,
} from "@/lib/validation";
import type {
  CartLineItem,
  MenuItem,
  MenuVariant,
  PaymentMethod,
  SpiceLevel,
} from "@/types/momo";

interface CartDrawerProps {
  isOpen: boolean;
  isStoreOpen: boolean;
  waitTimeMins: number;
  cart: CartLineItem[];
  totalItems: number;
  totalAmount: number;
  isItemSoldOut: (itemId: string) => boolean;
  getItemQuantity: (itemId: string, variantId?: string) => number;
  onClose: () => void;
  onAddMenuItem: (item: MenuItem, variant?: MenuVariant) => void;
  onIncrementKey: (key: string) => void;
  onDecrementKey: (key: string) => void;
  onRemoveKey: (key: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    spiceLevel: SpiceLevel;
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
  }) => void;
}

const UPSELL_LABELS: Record<string, string> = {
  "cold-coffee": "Add Cold Coffee",
  "extra-fiery-red-chutney": "Add Extra Red Chutney",
};

const SPICE_BUTTONS: Record<
  SpiceLevel,
  { label: string; emojis: string; sub: string }
> = {
  Mild: { label: "Mild", emojis: "🌶️", sub: "Light heat" },
  "Medium (Delhi Style)": {
    label: "Medium",
    emojis: "🌶️🌶️",
    sub: "Delhi style",
  },
  "Extra Spicy": { label: "Spicy", emojis: "🌶️🌶️🌶️", sub: "Fiery red" },
};

export function CartDrawer({
  isOpen,
  isStoreOpen,
  waitTimeMins,
  cart,
  totalItems,
  totalAmount,
  isItemSoldOut,
  getItemQuantity,
  onClose,
  onAddMenuItem,
  onIncrementKey,
  onDecrementKey,
  onRemoveKey,
  onClearCart,
  onPlaceOrder,
}: CartDrawerProps) {
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(
    cartConfig.defaultSpiceLevel
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const upsellItems = cartConfig.upsellItemIds
    .map((id) => cartConfig.menuItems.find((item) => item.id === id))
    .filter((item): item is MenuItem => item !== undefined)
    .filter((item) => !isItemSoldOut(item.id));

  const soldOutInCart = cart.filter((entry) => isItemSoldOut(entry.itemId));
  const availableCount = cart.length - soldOutInCart.length;

  const handlePhoneChange = (value: string) => {
    const normalized = normalizePhoneInput(value);
    setCustomerPhone(normalized);
    if (phoneError) {
      setPhoneError(validateOptionalPhone(normalized));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStoreOpen || availableCount === 0) return;

    const err = validateOptionalPhone(customerPhone);
    if (err) {
      setPhoneError(err);
      return;
    }

    onPlaceOrder({
      spiceLevel,
      customerName,
      customerPhone,
      paymentMethod,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close order drawer"
        onClick={onClose}
        className="absolute inset-0 bg-[#1C1917]/55 backdrop-blur-[2px] animate-fade-in"
      />

      {/* Slide-up Sheet */}
      <div className="relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E8DFD1] bg-[#FBF7F0] shadow-2xl animate-slide-up sm:rounded-3xl">
        {/* Grabber handle */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-12 rounded-full bg-[#D9CFC0]" />
        </div>

        {/* Drawer Header with clear labeled Clear & Close buttons */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E8DFD1] px-4 py-3">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-[21px] font-extrabold leading-tight tracking-[-0.02em] text-[#1C1917]"
            >
              Your Order
            </h2>
            <p className="text-[14px] font-medium text-[#4F473F] tabular-nums">
              {totalItems} {totalItems === 1 ? "item" : "items"} • Ready in ~
              {waitTimeMins} mins
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-[#E8DFD1] bg-white px-3 text-[14px] font-bold text-[#4F473F] transition hover:border-[#C83E2B]/40 hover:text-[#C83E2B] active:scale-[0.98]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[48px] items-center gap-1 rounded-xl bg-[#F2EBE0] px-3 text-[14px] font-bold text-[#1C1917] transition hover:bg-[#E6DCD0] active:scale-[0.98]"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
            {/* Cart Closed Warning */}
            {!isStoreOpen && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#D9CFC0] bg-[#F2EBE0] p-3.5 text-[15px] text-[#4F473F]">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#57534E]" />
                <p>
                  <strong className="text-[#1C1917]">
                    Cart is currently closed.
                  </strong>{" "}
                  Your items stay saved until we reopen.
                </p>
              </div>
            )}

            {/* Sold-out item notice */}
            {soldOutInCart.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#C83E2B]/30 bg-[#FEF2F2] p-3.5 text-[15px] text-[#9A2C1D]">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C83E2B]" />
                <p>
                  Some items just became <strong>Sold Out</strong> and will be
                  removed from your order.
                </p>
              </div>
            )}

            {/* Cart Items List */}
            {cart.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D9CFC0] bg-white p-8 text-center">
                <p className="font-display text-[18px] font-bold text-[#1C1917]">
                  Your order is empty
                </p>
                <p className="mt-1.5 text-[15px] text-[#4F473F]">
                  Tap + ADD on any dish to build your plate.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#1C1917] px-6 text-[15px] font-bold text-[#FBF7F0] transition-transform active:scale-[0.98]"
                >
                  Back to Menu
                </button>
              </div>
            ) : (
              <section className="divide-y divide-[#E8DFD1] rounded-2xl border border-[#E8DFD1] bg-white">
                {cart.map((entry) => {
                  const soldOut = isItemSoldOut(entry.itemId);
                  return (
                    <div
                      key={entry.key}
                      className={`flex items-center justify-between gap-3 p-3.5 ${
                        soldOut ? "opacity-55" : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <DietaryBadge isVeg={entry.isVeg} />
                          <p className="font-display truncate text-[16px] font-bold text-[#1C1917]">
                            {entry.name}
                          </p>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[15px]">
                          {entry.variantLabel && (
                            <span className="rounded-md bg-[#F2EBE0] px-2 py-0.5 text-[13px] font-bold text-[#4F473F]">
                              {entry.variantLabel}
                            </span>
                          )}
                          <span className="font-display text-[17px] font-extrabold text-[#1C1917] tabular-nums">
                            {formatINR(entry.price * entry.quantity)}
                          </span>
                          {soldOut && (
                            <span className="text-[14px] font-bold text-[#C83E2B]">
                              Sold Out
                            </span>
                          )}
                        </div>
                      </div>

                      {soldOut ? (
                        <button
                          type="button"
                          onClick={() => onRemoveKey(entry.key)}
                          className="inline-flex min-h-[48px] items-center rounded-xl border border-[#C83E2B]/40 px-3.5 text-[14px] font-bold text-[#C83E2B] active:scale-[0.98]"
                        >
                          Remove
                        </button>
                      ) : (
                        <div className="inline-flex min-h-[48px] shrink-0 items-center overflow-hidden rounded-xl border border-[#DFD5C7] bg-[#FBF7F0]">
                          <button
                            type="button"
                            onClick={() => onDecrementKey(entry.key)}
                            aria-label={`Remove one ${entry.name}`}
                            className="flex h-[48px] w-[46px] items-center justify-center text-[#1C1917] transition hover:bg-[#F2EBE0] active:scale-90"
                          >
                            <Minus className="h-4.5 w-4.5 stroke-[2.75]" />
                          </button>
                          <span className="font-display min-w-[28px] text-center text-[17px] font-extrabold text-[#1C1917] tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onIncrementKey(entry.key)}
                            aria-label={`Add one more ${entry.name}`}
                            className="flex h-[48px] w-[46px] items-center justify-center text-[#C83E2B] transition hover:bg-[#C83E2B]/10 active:scale-90"
                          >
                            <Plus className="h-4.5 w-4.5 stroke-[2.75]" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {/* One-tap Upsell Strip */}
            {upsellItems.length > 0 && cart.length > 0 && (
              <section aria-label="Quick add-ons">
                <div className="mb-2 flex items-center gap-1.5 text-[15px] font-bold text-[#1C1917]">
                  <Sparkles className="h-4 w-4 text-[#D97706]" />
                  <span>Add with your momos?</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {upsellItems.map((upsell) => {
                    const qty = getItemQuantity(upsell.id);
                    const price = upsell.basePrice ?? 0;
                    const label =
                      UPSELL_LABELS[upsell.id] ?? `Add ${upsell.name}`;
                    return (
                      <button
                        key={upsell.id}
                        type="button"
                        onClick={() => onAddMenuItem(upsell)}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[14.5px] font-bold transition-all active:scale-[0.98] ${
                          qty > 0
                            ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
                            : "border-[#DFD5C7] bg-white text-[#1C1917] hover:border-[#D97706]/60"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Plus className="h-4 w-4 stroke-[2.75]" />
                          <span>{label}</span>
                        </span>
                        <span className="font-display flex items-center gap-1.5 text-[16px] font-extrabold tabular-nums">
                          <span>{formatINR(price)}</span>
                          {qty > 0 && (
                            <span className="rounded-full bg-[#15803D] px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                              {qty}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Plain Visual Spice Level Selector */}
            {cart.length > 0 && (
              <section>
                <p className="mb-2 text-[15px] font-bold text-[#1C1917]">
                  Choose Spice Level
                </p>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="radiogroup"
                  aria-label="Spice level"
                >
                  {cartConfig.spiceLevels.map((level) => {
                    const active = spiceLevel === level;
                    const display = SPICE_BUTTONS[level];
                    return (
                      <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSpiceLevel(level)}
                        className={`flex min-h-[68px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-2 py-2 text-center transition-all active:scale-[0.98] ${
                          active
                            ? "border-[#C83E2B] bg-[#FFF5F3] text-[#9A2C1D]"
                            : "border-[#E8DFD1] bg-white text-[#1C1917] hover:border-[#D5C9B8]"
                        }`}
                      >
                        <span className="text-[15.5px] font-bold leading-tight">
                          {display.label}
                        </span>
                        <span
                          className="text-[14px] leading-none"
                          aria-hidden="true"
                        >
                          {display.emojis}
                        </span>
                        <span className="text-[12px] font-medium text-[#57534E]">
                          {display.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Plain Visual Payment Method Toggle */}
            {cart.length > 0 && (
              <section>
                <p className="mb-2 text-[15px] font-bold text-[#1C1917]">
                  How will you pay?
                </p>
                <div
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  role="radiogroup"
                  aria-label="Payment method"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === "upi"}
                    onClick={() => setPaymentMethod("upi")}
                    className={`flex min-h-[60px] items-center gap-3 rounded-2xl border-2 p-3 text-left transition-all active:scale-[0.98] ${
                      paymentMethod === "upi"
                        ? "border-[#15803D] bg-[#F0FDF4] text-[#14532D]"
                        : "border-[#E8DFD1] bg-white text-[#1C1917] hover:border-[#D5C9B8]"
                    }`}
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        paymentMethod === "upi"
                          ? "bg-[#15803D] text-white"
                          : "bg-[#F2EBE0] text-[#4F473F]"
                      }`}
                    >
                      <Smartphone className="h-5 w-5" />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-[15.5px] font-bold">
                        Pay Now via UPI
                      </span>
                      <span className="text-[13px] font-medium opacity-80">
                        GPay, PhonePe, or Paytm
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === "cart"}
                    onClick={() => setPaymentMethod("cart")}
                    className={`flex min-h-[60px] items-center gap-3 rounded-2xl border-2 p-3 text-left transition-all active:scale-[0.98] ${
                      paymentMethod === "cart"
                        ? "border-[#1C1917] bg-[#1C1917] text-[#FBF7F0]"
                        : "border-[#E8DFD1] bg-white text-[#1C1917] hover:border-[#D5C9B8]"
                    }`}
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        paymentMethod === "cart"
                          ? "bg-white/15 text-[#FBF7F0]"
                          : "bg-[#F2EBE0] text-[#4F473F]"
                      }`}
                    >
                      <Banknote className="h-5 w-5" />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-[15.5px] font-bold">
                        Pay Cash at Cart
                      </span>
                      <span className="text-[13px] font-medium opacity-75">
                        Pay when you pick up
                      </span>
                    </span>
                  </button>
                </div>
              </section>
            )}

            {/* Clearly Labeled Optional Customer Details */}
            {cart.length > 0 && (
              <section className="space-y-3 rounded-2xl border border-[#E8DFD1] bg-white p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="mb-1 block text-[14.5px] font-bold text-[#1C1917]"
                    >
                      Your Name{" "}
                      <span className="font-medium text-[#6B6258]">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rahul"
                      maxLength={60}
                      autoComplete="name"
                      className="min-h-[48px] w-full rounded-xl border border-[#DFD5C7] bg-[#FBF7F0] px-3.5 text-[15px] text-[#1C1917] placeholder:text-[#6B6258] focus:border-[#C83E2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="mb-1 block text-[14.5px] font-bold text-[#1C1917]"
                    >
                      Phone Number{" "}
                      <span className="font-medium text-[#6B6258]">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      inputMode="numeric"
                      value={customerPhone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      onBlur={() =>
                        setPhoneError(validateOptionalPhone(customerPhone))
                      }
                      placeholder="10-digit mobile"
                      maxLength={10}
                      autoComplete="tel-national"
                      className={`min-h-[48px] w-full rounded-xl border bg-[#FBF7F0] px-3.5 font-mono text-[15px] text-[#1C1917] placeholder:font-sans placeholder:text-[#6B6258] focus:bg-white focus:outline-none focus:ring-2 ${
                        phoneError
                          ? "border-[#C83E2B] focus:border-[#C83E2B] focus:ring-[#C83E2B]/20"
                          : "border-[#DFD5C7] focus:border-[#C83E2B] focus:ring-[#C83E2B]/15"
                      }`}
                    />
                  </div>
                </div>

                {phoneError && (
                  <p
                    className="text-[14px] font-bold text-[#C83E2B]"
                    role="alert"
                  >
                    {phoneError}
                  </p>
                )}
              </section>
            )}
          </div>

          {/* Sticky Drawer Footer CTA */}
          {cart.length > 0 && (
            <div className="border-t border-[#E8DFD1] bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[15px] font-bold text-[#4F473F]">
                  Total to Pay
                </span>
                <span className="font-display text-[24px] font-extrabold tracking-[-0.02em] text-[#1C1917] tabular-nums">
                  {formatINR(totalAmount)}
                </span>
              </div>

              <button
                type="submit"
                disabled={!isStoreOpen || availableCount === 0}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#C83E2B] px-5 text-[16px] font-extrabold text-[#FBF7F0] transition-all hover:bg-[#A93121] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#BFB4A7]"
              >
                {!isStoreOpen
                  ? "Cart Currently Closed"
                  : paymentMethod === "cart"
                    ? `Order & Send on WhatsApp • ${formatINR(totalAmount)}`
                    : `Order & Pay via UPI • ${formatINR(totalAmount)}`}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
