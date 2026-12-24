import { cartConfig } from "@/config/cartConfig";
import type { CartLineItem, OrderRecord } from "@/types/momo";

export function makeCartKey(itemId: string, variantId?: string): string {
  return variantId ? `${itemId}__${variantId}` : itemId;
}

export function getCartTotals(items: CartLineItem[]): {
  totalItems: number;
  totalAmount: number;
} {
  return items.reduce(
    (acc, item) => ({
      totalItems: acc.totalItems + item.quantity,
      totalAmount: acc.totalAmount + item.price * item.quantity,
    }),
    { totalItems: 0, totalAmount: 0 }
  );
}

/** Returns today's date string in IST (YYYY-MM-DD) for daily token numbering */
export function getISTDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Format a daily-style 3-digit token number from a counter (101..999) */
export function formatTokenNumber(seq: number): string {
  const bounded = ((seq - 101) % 899 + 899) % 899 + 101;
  return `T-${bounded}`;
}

/**
 * Generates a zero-fee UPI deep link (opens GPay / PhonePe / Paytm directly on mobile).
 * Format requested: upi://pay?pa={UPI_ID}&pn={BRAND_NAME}&am={TOTAL}&cu=INR&tn=Order_{TOKEN}
 */
export function buildUpiDeepLink(order: {
  totalAmount: number;
  token: string;
}): string {
  // Use %20 (via encodeURIComponent) rather than '+' for max GPay/PhonePe/Paytm compatibility
  const pa = cartConfig.upiId.trim();
  const pn = encodeURIComponent(cartConfig.upiPayeeName.trim());
  const am = order.totalAmount.toFixed(2);
  const tn = encodeURIComponent(`Order_${order.token}`);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

/** Generates a WhatsApp pre-filled message URL for instant order confirmation at the cart */
export function buildWhatsAppOrderUrl(order: OrderRecord): string {
  const itemLines = order.items.map((item) => {
    const variantSuffix = item.variantLabel ? ` (${item.variantLabel})` : "";
    const lineTotal = item.price * item.quantity;
    return `• ${item.quantity}x ${item.name}${variantSuffix} — ₹${lineTotal}`;
  });

  const paymentLine =
    order.paymentMethod === "upi"
      ? `Payment: UPI (${order.paymentStatus})`
      : "Payment: Pay at Cart (Cash/QR)";

  const customerLines: string[] = [];
  if (order.customerName) customerLines.push(`Name: ${order.customerName}`);
  if (order.customerPhone) customerLines.push(`Phone: ${order.customerPhone}`);

  const message = [
    `*New Order — ${cartConfig.brandName}*`,
    `Token: *${order.token}*`,
    `Spot: ${order.delhiLandmark}`,
    "",
    "*Items:*",
    ...itemLines,
    "",
    `Spice Level: *${order.spiceLevel}*`,
    `Total: *₹${order.totalAmount}*`,
    paymentLine,
    `Est. Wait: ~${order.waitTimeMins} mins`,
    ...(customerLines.length > 0 ? ["", ...customerLines] : []),
  ].join("\n");

  const cleanPhone = cartConfig.ownerWhatsApp.replace(/\D/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function formatOrderTimeIST(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}
