"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { formatINR } from "@/config/cartConfig";
import { MenuThumb } from "@/components/MenuThumb";
import type { MenuItem, MenuVariant } from "@/types/momo";

interface MenuItemCardProps {
  item: MenuItem;
  isSoldOut: boolean;
  imageExists?: boolean;
  eagerImage?: boolean;
  getQuantity: (itemId: string, variantId?: string) => number;
  getTotalQuantity: (itemId: string) => number;
  onAdd: (item: MenuItem, variant?: MenuVariant) => void;
  onDecrement: (itemId: string, variantId?: string) => void;
}

/**
 * Effortless, high-contrast editorial menu row (ages 10–50 friendly):
 * - 76×76 instant-scan thumbnail with FSSAI overlay
 * - 17px bold dish title + 15px high-contrast description
 * - ≥48px mistake-proof Half/Full toggles, + ADD, and - / + steppers
 * - Bold 16px+ tabular-nums prices on every choice
 */
export function MenuItemCard({
  item,
  isSoldOut,
  imageExists = false,
  eagerImage = false,
  getQuantity,
  getTotalQuantity,
  onAdd,
  onDecrement,
}: MenuItemCardProps) {
  const hasVariants = Boolean(item.variants && item.variants.length > 0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    item.variants?.[0]?.id ?? ""
  );

  const selectedVariant: MenuVariant | undefined = hasVariants
    ? item.variants?.find((v) => v.id === selectedVariantId) ?? item.variants?.[0]
    : undefined;

  const displayIsVeg =
    selectedVariant && typeof selectedVariant.isVeg === "boolean"
      ? selectedVariant.isVeg
      : item.isVeg;

  const displayPrice = selectedVariant
    ? selectedVariant.price
    : (item.basePrice ?? 0);

  const selectedQty = getQuantity(item.id, selectedVariant?.id);
  const totalQtyAcrossVariants = getTotalQuantity(item.id);
  const otherVariantQty = totalQtyAcrossVariants - selectedQty;

  const isGoldBadge =
    item.badge === "Best Seller" ||
    item.badge === "Must Try" ||
    item.badge === "Crowd Fav" ||
    item.badge === "Fresh Batch";

  return (
    <article
      className={`py-4 transition-colors ${isSoldOut ? "opacity-65" : ""}`}
    >
      {/* Top Split: 76×76 Thumbnail + Readable Title & Description */}
      <div className="flex items-start gap-3.5">
        <MenuThumb
          item={item}
          isVeg={displayIsVeg}
          isSoldOut={isSoldOut}
          imageExists={imageExists}
          eager={eagerImage}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`font-display text-[17px] font-bold leading-snug tracking-[-0.015em] ${
                isSoldOut ? "text-[#57534E] line-through" : "text-[#1C1917]"
              }`}
            >
              {item.name}
            </h3>
            {!isSoldOut && item.badge && (
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                  item.badge === "Spicy Hit"
                    ? "bg-[#C83E2B]/12 text-[#A93121]"
                    : isGoldBadge
                      ? "bg-[#FEF3C7] text-[#92400E]"
                      : "bg-[#F2EBE0] text-[#4F473F]"
                }`}
              >
                {item.badge}
              </span>
            )}
          </div>

          <p className="mt-1 text-[15px] leading-[1.4] text-[#4F473F]">
            {item.description}
          </p>

          {otherVariantQty > 0 && (
            <p className="mt-1 text-[13.5px] font-semibold text-[#C83E2B]">
              +{otherVariantQty} other size in your order
            </p>
          )}
        </div>
      </div>

      {/* Bottom Action Bar: Mistake-proof ≥48px Half/Full Pills + Bold Price + + ADD / Stepper */}
      {hasVariants && item.variants ? (
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Half / Full Segmented Pills (48px tall, 16px+ bold prices) */}
          <div
            className="grid flex-1 grid-cols-2 gap-1.5 rounded-xl bg-[#F2EBE0] p-1"
            role="group"
            aria-label={`Choose option for ${item.name}`}
          >
            {item.variants.map((variant) => {
              const active = variant.id === selectedVariant?.id;
              const variantQty = getQuantity(item.id, variant.id);
              return (
                <button
                  key={variant.id}
                  type="button"
                  disabled={isSoldOut}
                  onClick={() => setSelectedVariantId(variant.id)}
                  aria-pressed={active}
                  className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[15px] font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed ${
                    active
                      ? "bg-white text-[#1C1917] shadow-[0_1px_3px_rgba(28,25,23,0.12)] ring-1 ring-[#1C1917]/10"
                      : "text-[#4F473F] hover:text-[#1C1917]"
                  }`}
                >
                  <span>{variant.label}</span>
                  <span className="font-display text-[16px] font-extrabold tabular-nums">
                    {formatINR(variant.price)}
                  </span>
                  {variantQty > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C83E2B] px-1 font-mono text-[11px] font-bold text-white tabular-nums">
                      {variantQty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Action: + ADD or - [qty] + Stepper (48px tall) */}
          <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
            <div className="sm:hidden">
              <span className="font-display text-[19px] font-extrabold text-[#1C1917] tabular-nums">
                {formatINR(displayPrice)}
              </span>
              {selectedVariant?.portionNote && (
                <span className="ml-2 text-[13.5px] font-medium text-[#57534E]">
                  {selectedVariant.portionNote}
                </span>
              )}
            </div>

            {isSoldOut ? (
              <button
                type="button"
                disabled
                className="inline-flex min-h-[48px] min-w-[116px] cursor-not-allowed items-center justify-center rounded-xl border border-[#DFD5C7] bg-[#EDE5D8] px-4 text-[14px] font-bold text-[#57534E]"
              >
                Sold Out
              </button>
            ) : selectedQty === 0 ? (
              <button
                type="button"
                onClick={() => onAdd(item, selectedVariant)}
                className="inline-flex min-h-[48px] min-w-[116px] items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] px-4 text-[15px] font-bold tracking-wide text-[#FBF7F0] transition-all hover:bg-[#C83E2B] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0]"
              >
                <Plus className="h-4.5 w-4.5 stroke-[2.75]" />
                <span>ADD</span>
              </button>
            ) : (
              <div
                className="inline-flex min-h-[48px] items-center overflow-hidden rounded-xl bg-[#1C1917] text-[#FBF7F0]"
                aria-label={`Quantity controls for ${item.name}`}
              >
                <button
                  type="button"
                  onClick={() => onDecrement(item.id, selectedVariant?.id)}
                  aria-label={`Remove one ${item.name}${selectedVariant ? ` ${selectedVariant.label}` : ""}`}
                  className="flex h-[48px] w-[46px] items-center justify-center transition-colors hover:bg-white/15 active:scale-[0.92]"
                >
                  <Minus className="h-4.5 w-4.5 stroke-[2.75]" />
                </button>
                <span className="font-display min-w-[30px] text-center text-[17px] font-extrabold tabular-nums">
                  {selectedQty}
                </span>
                <button
                  type="button"
                  onClick={() => onAdd(item, selectedVariant)}
                  aria-label={`Add one more ${item.name}${selectedVariant ? ` ${selectedVariant.label}` : ""}`}
                  className="flex h-[48px] w-[46px] items-center justify-center transition-colors hover:bg-white/15 active:scale-[0.92]"
                >
                  <Plus className="h-4.5 w-4.5 stroke-[2.75]" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Single-price row: big bold price left + 48px + ADD / Stepper right */
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[20px] font-extrabold leading-none text-[#1C1917] tabular-nums">
              {formatINR(displayPrice)}
            </span>
            <span className="text-[13.5px] font-medium text-[#57534E]">
              {item.badge === "Add-on" ? "1 dip cup" : "1 glass"}
            </span>
          </div>

          {isSoldOut ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-[48px] min-w-[116px] cursor-not-allowed items-center justify-center rounded-xl border border-[#DFD5C7] bg-[#EDE5D8] px-4 text-[14px] font-bold text-[#57534E]"
            >
              Sold Out
            </button>
          ) : selectedQty === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(item, selectedVariant)}
              className="inline-flex min-h-[48px] min-w-[116px] items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] px-4 text-[15px] font-bold tracking-wide text-[#FBF7F0] transition-all hover:bg-[#C83E2B] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0]"
            >
              <Plus className="h-4.5 w-4.5 stroke-[2.75]" />
              <span>ADD</span>
            </button>
          ) : (
            <div
              className="inline-flex min-h-[48px] items-center overflow-hidden rounded-xl bg-[#1C1917] text-[#FBF7F0]"
              aria-label={`Quantity controls for ${item.name}`}
            >
              <button
                type="button"
                onClick={() => onDecrement(item.id, selectedVariant?.id)}
                aria-label={`Remove one ${item.name}`}
                className="flex h-[48px] w-[46px] items-center justify-center transition-colors hover:bg-white/15 active:scale-[0.92]"
              >
                <Minus className="h-4.5 w-4.5 stroke-[2.75]" />
              </button>
              <span className="font-display min-w-[30px] text-center text-[17px] font-extrabold tabular-nums">
                {selectedQty}
              </span>
              <button
                type="button"
                onClick={() => onAdd(item, selectedVariant)}
                aria-label={`Add one more ${item.name}`}
                className="flex h-[48px] w-[46px] items-center justify-center transition-colors hover:bg-white/15 active:scale-[0.92]"
              >
                <Plus className="h-4.5 w-4.5 stroke-[2.75]" />
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
