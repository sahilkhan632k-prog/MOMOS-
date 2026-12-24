"use client";

import { useState } from "react";
import { DietaryBadge } from "@/components/DietaryBadge";
import type { MenuItem } from "@/types/momo";

interface MenuThumbProps {
  item: MenuItem;
  isVeg: boolean;
  isSoldOut?: boolean;
  /** True only when the corresponding file exists inside /public/menu/ (avoids 404 console noise) */
  imageExists?: boolean;
  /** Above-the-fold items load eagerly; below-the-fold items use loading="lazy" */
  eager?: boolean;
}

function getTextureMeta(item: MenuItem): { label: string; tint: string } {
  if (item.category === "steamed") return { label: "Steamed", tint: "text-[#8E7F6F]" };
  if (item.category === "kurkure") return { label: "Crispy", tint: "text-[#B45309]" };
  if (item.category === "pan-fried") return { label: "Wok", tint: "text-[#C83E2B]" };
  if (item.id.includes("red-chutney")) return { label: "Spicy Dip", tint: "text-[#C83E2B]" };
  if (item.id.includes("mayo")) return { label: "Mayo Dip", tint: "text-[#8E7F6F]" };
  if (item.id.includes("mojito")) return { label: "Mint Fizz", tint: "text-[#15803D]" };
  if (item.id.includes("coffee")) return { label: "Cold Brew", tint: "text-[#6B4226]" };
  return { label: "Fresh", tint: "text-[#6B6258]" };
}

/**
 * 76×76 instant-scan thumbnail with:
 * - real photo (`object-cover`) when present in `/public/menu/`
 * - graceful warm `#F2EBE0` illustrated texture square fallback
 * - compact FSSAI Veg/Non-Veg badge overlaid in top-left corner
 */
export function MenuThumb({
  item,
  isVeg,
  isSoldOut = false,
  imageExists = false,
  eager = false,
}: MenuThumbProps) {
  const [imgError, setImgError] = useState(false);
  const showRealImage = imageExists && !imgError && Boolean(item.image);
  const texture = getTextureMeta(item);

  return (
    <div
      className={`relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border border-[#E6DAC8] bg-[#F2EBE0] ${
        isSoldOut ? "grayscale opacity-65" : ""
      }`}
    >
      {showRealImage ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={item.image}
          alt={item.name}
          width={76}
          height={76}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setImgError(true)}
          className="aspect-square h-full w-full object-cover"
        />
      ) : (
        <div
          className="dish-placeholder-bg flex h-full w-full flex-col items-center justify-center pt-2"
          aria-hidden="true"
        >
          {item.category === "steamed" && (
            <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#7F7061]" fill="none">
              <path
                d="M19 16.5C18.4 14.8 19.6 13.7 19 12"
                stroke="#C83E2B"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M24 15.5C23.4 13.7 24.6 12.4 24 10.5"
                stroke="#C83E2B"
                strokeWidth="1.7"
                strokeLinecap="round"
                opacity="0.9"
              />
              <path
                d="M29 16.5C28.4 14.8 29.6 13.7 29 12"
                stroke="#C83E2B"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M12 29.5C12 22.8 17 18.5 24 18.5C31 18.5 36 22.8 36 29.5C36 31.8 34.2 33 31.8 33H16.2C13.8 33 12 31.8 12 29.5Z"
                fill="#FBF7F0"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path d="M24 19V25.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M19.3 20.5L21.3 25.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M28.7 20.5L26.7 25.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M11 36.2H37" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
            </svg>
          )}

          {item.category === "kurkure" && (
            <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none">
              <path d="M14 15L16 17.5M34 14.5L32 17M24 10.5V13.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
              <path
                d="M11.5 30.5L14 25L18 21L24 18.2L30 21L34 25L36.5 30.5C36.5 33 34 34.5 31 34.5H17C14 34.5 11.5 33 11.5 30.5Z"
                fill="#FDE68A"
                fillOpacity="0.58"
                stroke="#B45309"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <circle cx="20" cy="26.5" r="1.2" fill="#B45309" opacity="0.65" />
              <circle cx="26.5" cy="24.5" r="1.1" fill="#B45309" opacity="0.65" />
              <circle cx="28.5" cy="30" r="1.2" fill="#B45309" opacity="0.65" />
              <path d="M11 37.5H37" stroke="#8E7F6F" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
            </svg>
          )}

          {item.category === "pan-fried" && (
            <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#7F7061]" fill="none">
              <path d="M17.5 14.5C17 13 18 12 17.5 10.5" stroke="#C83E2B" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M24 13.5C23.5 11.9 24.5 10.8 24 9.5" stroke="#C83E2B" strokeWidth="1.7" strokeLinecap="round" />
              <path
                d="M12.5 29C12.5 23.2 17 19.5 22.8 19.5C28.6 19.5 33 23.2 33 29C33 30.8 31.6 31.8 29.8 31.8H15.8C14 31.8 12.5 30.8 12.5 29Z"
                fill="#C83E2B"
                fillOpacity="0.16"
                stroke="#C83E2B"
                strokeWidth="1.6"
              />
              <circle cx="30" cy="18.2" r="1.9" fill="#C83E2B" opacity="0.8" />
              <circle cx="17" cy="19.2" r="1.5" fill="#15803D" opacity="0.7" />
              <path d="M9 32H34.5C34.5 35.8 31.2 38 27 38H16.5C12.3 38 9 35.8 9 32Z" fill="#1C1917" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.5" />
              <path d="M34.5 33.2L41 30.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          )}

          {item.category === "combos-drinks" &&
            (item.id.includes("chutney") || item.id.includes("mayo")) && (
              <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#7F7061]" fill="none">
                <path
                  d="M12.5 24C12.5 21 17.6 19.5 24 19.5C30.4 19.5 35.5 21 35.5 24"
                  fill={item.id.includes("red") ? "#C83E2B" : "#FBF7F0"}
                  fillOpacity={item.id.includes("red") ? "0.35" : "1"}
                  stroke={item.id.includes("red") ? "#C83E2B" : "currentColor"}
                  strokeWidth="1.6"
                />
                <path
                  d="M11.5 24H36.5L33.5 34.2C33.1 35.5 31.9 36.5 30.5 36.5H17.5C16.1 36.5 14.9 35.5 14.5 34.2L11.5 24Z"
                  fill="#FBF7F0"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M16.5 24.5C19 23 21.8 23.2 24 24.2C26.2 23.2 29 23 31.5 24.5"
                  stroke={item.id.includes("red") ? "#C83E2B" : "#D97706"}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            )}

          {item.category === "combos-drinks" &&
            (item.id.includes("mojito") || item.id.includes("coffee")) && (
              <svg viewBox="0 0 48 48" className="h-9 w-9 text-[#7F7061]" fill="none">
                <path d="M27.5 9L24.5 19" stroke={item.id.includes("mojito") ? "#15803D" : "#6B4226"} strokeWidth="2" strokeLinecap="round" />
                <path
                  d="M16 17.5H32L29.8 36.5C29.6 37.7 28.6 38.5 27.4 38.5H20.6C19.4 38.5 18.4 37.7 18.2 36.5L16 17.5Z"
                  fill={item.id.includes("mojito") ? "#DCFCE7" : "#D6C1AB"}
                  fillOpacity="0.72"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path d="M17.2 24C20 22.8 22.8 25 25.2 23.5C27.5 22.2 29.6 23.6 30.9 23" stroke={item.id.includes("mojito") ? "#15803D" : "#6B4226"} strokeWidth="1.5" strokeLinecap="round" />
                <path d="M14.5 17.5H33.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            )}

          <span
            className={`mt-0.5 font-mono text-[8.5px] font-bold uppercase tracking-[0.1em] ${texture.tint}`}
          >
            {texture.label}
          </span>
        </div>
      )}

      {/* Top-left compact Veg/Non-Veg FSSAI dot badge overlay */}
      <span
        className="pointer-events-none absolute left-1.5 top-1.5 inline-flex rounded-[4px] bg-white/95 p-[1.5px] shadow-[0_1px_3px_rgba(28,25,23,0.18)] backdrop-blur-[2px]"
      >
        <DietaryBadge isVeg={isVeg} />
      </span>

      {/* Sold Out dim ribbon */}
      {isSoldOut && (
        <span className="absolute inset-x-0 bottom-0 bg-[#1C1917]/80 py-0.5 text-center font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#FBF7F0]">
          Sold Out
        </span>
      )}
    </div>
  );
}
