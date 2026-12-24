"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  Smartphone,
} from "lucide-react";
import { cartConfig, formatINR } from "@/config/cartConfig";
import { BrandMark } from "@/components/BrandMark";
import {
  buildUpiDeepLink,
  buildWhatsAppOrderUrl,
  formatOrderTimeIST,
} from "@/lib/order";
import type { OrderRecord } from "@/types/momo";

interface OrderTokenViewProps {
  order: OrderRecord;
  onMarkUpiPaid: () => void;
  onBackToMenu: () => void;
  onStartFreshOrder: () => void;
}

export function OrderTokenView({
  order,
  onMarkUpiPaid,
  onBackToMenu,
  onStartFreshOrder,
}: OrderTokenViewProps) {
  const [copied, setCopied] = useState(false);

  const upiLink = buildUpiDeepLink({
    totalAmount: order.totalAmount,
    token: order.token,
  });
  const whatsappUrl = buildWhatsAppOrderUrl(order);
  const placedTime = formatOrderTimeIST(order.createdAt);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(cartConfig.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = cartConfig.upiId;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const isUpi = order.paymentMethod === "upi";
  const isMarkedPaid = order.paymentStatus.includes("Marked Paid");

  return (
    <section
      aria-label="Order token confirmation"
      className="mx-auto max-w-md px-4 py-5 pb-14 animate-fade-in"
    >
      {/* Top Action Row */}
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-[13.5px] font-semibold text-[#1C1917] transition hover:bg-[#F2EBE0] active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Menu</span>
        </button>

        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B6258]">
          Counter Ticket
        </span>
      </div>

      {/* Thermal Kitchen Receipt / Numbered Ticket */}
      <div className="drop-shadow-[0_6px_18px_rgba(28,25,23,0.06)]">
        <div className="receipt-edge-top w-full" aria-hidden="true" />

        <div className="border-x border-[#E8DFD1] bg-white px-5 pb-6 pt-5">
          {/* Printed Receipt Header */}
          <div className="flex flex-col items-center text-center">
            <BrandMark size="md" />
            <p className="font-display mt-2.5 text-[18px] font-extrabold tracking-[-0.02em] text-[#1C1917]">
              {cartConfig.brandName}
            </p>
            <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B6258]">
              {cartConfig.brandEyebrow}
            </p>
          </div>

          <div className="my-4 border-t border-dashed border-[#D8CEBE]" />

          {/* Oversized Numbered Token */}
          <div className="text-center">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#6B6258]">
              Kitchen Token No.
            </p>
            <p className="font-display mt-1 text-[64px] font-extrabold leading-[0.95] tracking-[-0.04em] text-[#1C1917] tabular-nums">
              {order.token}
            </p>

            {/* Clear Status Ribbon */}
            <div className="mt-4 flex justify-center">
              {isMarkedPaid ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#15803D]/25 bg-[#F0FDF4] px-4 py-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#15803D]">
                  <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                  PAID (UPI)
                </span>
              ) : isUpi ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#D97706]/30 bg-[#FEF3C7] px-4 py-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#B45309]">
                  <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                  AWAITING UPI PAYMENT
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#D97706]/35 bg-[#FFF7ED] px-4 py-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#C2410C]">
                  <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                  COLLECT CASH
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center justify-center gap-3 font-mono text-[11px] font-medium text-[#6B6258] tabular-nums">
              {placedTime && <span>{placedTime}</span>}
              {placedTime && <span aria-hidden="true">·</span>}
              <span>Est. ~{order.waitTimeMins} mins</span>
            </div>
          </div>

          <div className="my-5 border-t border-dashed border-[#D8CEBE]" />

          {/* Thermal Itemized Breakdown Table */}
          <div>
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E8275]">
              <span>Qty / Item</span>
              <span>Amt</span>
            </div>

            <ul className="space-y-3">
              {order.items.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start justify-between gap-3 text-[15px]"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-mono font-bold text-[#1C1917] tabular-nums">
                      {item.quantity}x
                    </span>{" "}
                    <span className="font-bold text-[#1C1917]">
                      {item.name}
                    </span>
                    {item.variantLabel && (
                      <span className="ml-1 text-[14px] text-[#4F473F]">
                        ({item.variantLabel})
                      </span>
                    )}
                    <span className="ml-1.5 inline-block font-mono text-[11px] font-bold uppercase text-[#6B6258]">
                      {item.isVeg ? "V" : "NV"}
                    </span>
                  </div>
                  <span className="font-display shrink-0 text-[16.5px] font-extrabold text-[#1C1917] tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="my-4 border-t border-dashed border-[#D8CEBE]" />

            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B6258]">
                Total ({order.totalItems}{" "}
                {order.totalItems === 1 ? "item" : "items"})
              </span>
              <span className="font-display text-[26px] font-extrabold leading-none tracking-[-0.02em] text-[#1C1917] tabular-nums">
                {formatINR(order.totalAmount)}
              </span>
            </div>

            <div className="my-4 border-t border-dashed border-[#D8CEBE]" />

            {/* Meta Grid */}
            <dl className="space-y-1.5 font-mono text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#8E8275]">SPICE</dt>
                <dd className="font-bold text-[#C83E2B]">{order.spiceLevel}</dd>
              </div>
              {order.customerName && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#8E8275]">NAME</dt>
                  <dd className="font-bold text-[#1C1917]">
                    {order.customerName}
                  </dd>
                </div>
              )}
              {order.customerPhone && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#8E8275]">PHONE</dt>
                  <dd className="font-bold text-[#1C1917] tabular-nums">
                    {order.customerPhone}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-[#8E8275]">SPOT</dt>
                <dd className="min-w-0 text-right">
                  <a
                    href={cartConfig.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1 font-sans text-[12px] font-semibold text-[#1C1917] hover:text-[#C83E2B]"
                  >
                    <MapPin className="h-3 w-3 shrink-0 text-[#C83E2B]" />
                    <span className="truncate">{order.delhiLandmark}</span>
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          <div className="my-5 border-t border-dashed border-[#D8CEBE]" />

          {/* Zero-Fee UPI Payment Box */}
          {isUpi && (
            <div className="mb-4 rounded-2xl border border-[#15803D]/25 bg-[#F0FDF4] p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#15803D]">
                Step 1 · Zero-Fee UPI Pay
              </p>

              <a
                href={upiLink}
                className="mt-2.5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 text-[14.5px] font-bold text-white transition-transform hover:bg-[#166534] active:scale-[0.98]"
              >
                <Smartphone className="h-4 w-4" />
                <span>Pay {formatINR(order.totalAmount)} via UPI App</span>
              </a>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#15803D]/20 bg-white px-3 py-1.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-medium text-[#6B6258]">
                    Or copy UPI ID
                  </p>
                  <p className="truncate font-mono text-[12.5px] font-bold text-[#1C1917]">
                    {cartConfig.upiId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl bg-[#F2EBE0] px-3.5 text-[14px] font-bold text-[#1C1917] transition active:scale-[0.96]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#15803D]" />
                      <span className="text-[#15803D]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {!isMarkedPaid ? (
                <button
                  type="button"
                  onClick={onMarkUpiPaid}
                  className="mt-2.5 flex min-h-[48px] w-full items-center justify-center rounded-xl border-2 border-[#15803D]/35 bg-white text-[14.5px] font-bold text-[#15803D] transition hover:bg-[#DCFCE7]/50 active:scale-[0.98]"
                >
                  I&apos;ve Completed UPI Payment
                </button>
              ) : (
                <p className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-[#DCFCE7] px-3 py-2 text-[12px] font-semibold text-[#14532D]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                  Confirm credit on cart soundbox / phone at pickup
                </p>
              )}
            </div>
          )}

          {/* Prominent Full-Width WhatsApp CTA */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#C83E2B] px-4 text-[15px] font-bold text-[#FBF7F0] transition-all hover:bg-[#A93121] active:scale-[0.98]"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Send Order on WhatsApp</span>
          </a>

          <p className="mt-2 text-center text-[11px] font-medium text-[#6B6258]">
            Pre-fills Token, items, spice level & total for instant prep.
          </p>

          <button
            type="button"
            onClick={onStartFreshOrder}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#E8DFD1] bg-[#FBF7F0] text-[13px] font-semibold text-[#6B6258] transition hover:border-[#1C1917]/40 hover:text-[#1C1917] active:scale-[0.98]"
          >
            Done · Start a New Order
          </button>

          <p className="mt-4 text-center font-mono text-[9.5px] uppercase tracking-[0.22em] text-[#B3A89A]">
            Thank You · Visit Again
          </p>
        </div>

        <div className="receipt-edge-bottom w-full" aria-hidden="true" />
      </div>
    </section>
  );
}
