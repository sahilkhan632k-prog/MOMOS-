"use client";

import { MapPin, ReceiptText } from "lucide-react";
import { cartConfig } from "@/config/cartConfig";
import { BrandMark } from "@/components/BrandMark";

interface StatusHeaderProps {
  isOpen: boolean;
  waitTimeMins: number;
  activeToken?: string | null;
  onViewToken?: () => void;
}

export function StatusHeader({
  isOpen,
  waitTimeMins,
  activeToken,
  onViewToken,
}: StatusHeaderProps) {
  return (
    <header className="bg-[#FBF7F0]">
      <div className="mx-auto max-w-2xl px-4 pb-2 pt-3">
        {/* Slim Editorial Restaurant Masthead so 4–5 photo rows fit on one phone screen */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#C83E2B]">
                {cartConfig.brandEyebrow}
              </p>
              <h1 className="font-display truncate text-[21px] font-extrabold leading-none tracking-[-0.03em] text-[#1C1917] sm:text-[23px]">
                {cartConfig.brandName}
              </h1>
            </div>
          </div>

          {/* Compact Live Status Pill */}
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold tracking-tight tabular-nums ${
              isOpen
                ? "border-[#15803D]/25 bg-[#F0FDF4] text-[#15803D]"
                : "border-[#D9CFC0] bg-[#F2EBE0] text-[#6B6258]"
            }`}
            role="status"
            aria-live="polite"
          >
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              {isOpen && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#15803D] opacity-70" />
              )}
              <span
                className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                  isOpen ? "bg-[#15803D]" : "bg-[#6B6258]"
                }`}
              />
            </span>
            <span>{isOpen ? `Open • ~${waitTimeMins}m` : "Closed"}</span>
          </div>
        </div>

        {/* Ultra-slim landmark line */}
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[13px] text-[#4F473F]">
          <a
            href={cartConfig.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-0 items-center gap-1 font-medium text-[#4F473F] transition-colors hover:text-[#C83E2B]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C83E2B]" />
            <span className="truncate">{cartConfig.delhiLandmark}</span>
          </a>
          <span className="hidden shrink-0 text-[#6B6258] sm:inline">
            {cartConfig.tagline}
          </span>
        </div>

        {/* Active Token Quick Return Strip */}
        {activeToken && onViewToken && (
          <button
            type="button"
            onClick={onViewToken}
            className="mt-2.5 flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#C83E2B]/30 bg-white px-3.5 py-2 text-left text-[15px] font-semibold text-[#1C1917] transition-transform hover:border-[#C83E2B]/60 active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-2">
              <ReceiptText className="h-4.5 w-4.5 text-[#C83E2B]" />
              <span>
                Your Order:{" "}
                <strong className="font-mono font-bold tabular-nums text-[#C83E2B]">
                  {activeToken}
                </strong>
              </span>
            </span>
            <span className="text-[14px] font-bold text-[#C83E2B]">
              View Receipt →
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
