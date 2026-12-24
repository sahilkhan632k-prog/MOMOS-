"use client";

import { useState } from "react";
import { Clock, Eye, MapPin, Phone } from "lucide-react";
import { cartConfig } from "@/config/cartConfig";
import { BrandMark } from "@/components/BrandMark";

interface ClosedShopOverlayProps {
  reopenMessage?: string;
  memeExists?: boolean;
  onPeekMenu: () => void;
}

/**
 * Friendly shutdown / closed-shop screen displayed when the owner taps
 * "Shut Down Business". Automatically shows `/public/closed-cat.jpg` once
 * dropped in; renders a warm sleepy-cat SVG meme card placeholder until then.
 */
export function ClosedShopOverlay({
  reopenMessage,
  memeExists = false,
  onPeekMenu,
}: ClosedShopOverlayProps) {
  const [imgError, setImgError] = useState(false);
  const showPhoto = memeExists && !imgError && Boolean(cartConfig.closedMemeImage);
  const displayMessage =
    reopenMessage?.trim() || cartConfig.defaultReopenMessage;

  return (
    <section
      aria-label="Shop currently closed"
      className="mx-auto max-w-md px-4 py-6 pb-14 animate-fade-in"
    >
      <div className="overflow-hidden rounded-3xl border border-[#E8DFD1] bg-white p-6 text-center shadow-[0_8px_28px_rgba(28,25,23,0.06)]">
        <div className="flex justify-center">
          <BrandMark size="md" />
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#D9CFC0] bg-[#F2EBE0] px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#4F473F]">
          <span className="h-2 w-2 rounded-full bg-[#C83E2B]" />
          Closed Right Now
        </div>

        {/* Cat Meme Frame */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#E8DFD1] bg-[#FBF7F0]">
          {showPhoto ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={cartConfig.closedMemeImage}
              alt="Sorry, we are closed right now"
              onError={() => setImgError(true)}
              className="mx-auto max-h-[300px] w-full scale-[1.04] object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center px-5 py-8">
              {/* Cute inline sleepy-cat placeholder until the owner sends their meme picture */}
              <svg
                viewBox="0 0 180 130"
                className="h-32 w-44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                {/* Soft cushion shadow */}
                <ellipse cx="90" cy="110" rx="64" ry="12" fill="#E8DFD1" />
                {/* Ears */}
                <path
                  d="M52 58L44 26L74 42Z"
                  fill="#F2EBE0"
                  stroke="#1C1917"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path d="M54 50L50 34L66 43Z" fill="#E8B4A6" />
                <path
                  d="M128 58L136 26L106 42Z"
                  fill="#F2EBE0"
                  stroke="#1C1917"
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <path d="M126 50L130 34L114 43Z" fill="#E8B4A6" />
                {/* Round chubby cat face */}
                <ellipse
                  cx="90"
                  cy="74"
                  rx="48"
                  ry="38"
                  fill="#FFFFFF"
                  stroke="#1C1917"
                  strokeWidth="3.2"
                />
                {/* Cute sad/sleepy closed eyes */}
                <path
                  d="M62 72C66 78 75 78 79 72"
                  stroke="#1C1917"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M101 72C105 78 114 78 118 72"
                  stroke="#1C1917"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                {/* Blush */}
                <ellipse cx="58" cy="82" rx="7" ry="4" fill="#C83E2B" opacity="0.22" />
                <ellipse cx="122" cy="82" rx="7" ry="4" fill="#C83E2B" opacity="0.22" />
                {/* Nose + tiny sad mouth */}
                <path d="M86 80H94L90 85Z" fill="#C83E2B" />
                <path
                  d="M82 93C86 89 94 89 98 93"
                  stroke="#1C1917"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                {/* Whiskers */}
                <path d="M34 76L50 78M32 84L49 84" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
                <path d="M146 76L130 78M148 84L131 84" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
                {/* Zzz sleep bubbles */}
                <text x="136" y="34" fill="#C83E2B" fontSize="16" fontWeight="800" fontFamily="ui-monospace, monospace">Z</text>
                <text x="150" y="23" fill="#D97706" fontSize="12" fontWeight="800" fontFamily="ui-monospace, monospace">z</text>
              </svg>
              <p className="font-mono mt-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8E8275]">
                Drop your cat meme at public/closed-cat.jpg
              </p>
            </div>
          )}
        </div>

        {/* Friendly Apology & Reopen Time */}
        <h2 className="font-display mt-5 text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-[#1C1917]">
          Sorry, we are not open right now!
        </h2>

        <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-2xl border border-[#D97706]/30 bg-[#FEF3C7] px-4 py-2.5 text-[15.5px] font-bold text-[#92400E]">
          <Clock className="h-4.5 w-4.5 shrink-0 text-[#D97706]" />
          <span>{displayMessage}</span>
        </div>

        <p className="mt-3 text-[14.5px] leading-relaxed text-[#4F473F]">
          The steamer is resting so we can serve your next batch fresh &amp;
          piping hot.
        </p>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-1 gap-2.5">
          <a
            href={`tel:${cartConfig.phoneTel}`}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1C1917] px-4 text-[15px] font-bold text-[#FBF7F0] transition hover:bg-[#C83E2B] active:scale-[0.98]"
          >
            <Phone className="h-4.5 w-4.5" />
            <span>Call {cartConfig.phoneDisplay}</span>
          </a>

          <button
            type="button"
            onClick={onPeekMenu}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E8DFD1] bg-[#FBF7F0] px-4 text-[14.5px] font-bold text-[#1C1917] transition hover:border-[#1C1917]/40 active:scale-[0.98]"
          >
            <Eye className="h-4 w-4" />
            <span>Peek at Menu Prices</span>
          </button>
        </div>

        {/* Landmark & Discreet Owner Link */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-[#E8DFD1] pt-4 text-[13px] text-[#6B6258]">
          <a
            href={cartConfig.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium hover:text-[#C83E2B]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#C83E2B]" />
            <span>{cartConfig.delhiLandmark}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
