"use client";

import { ArrowRight } from "lucide-react";
import { formatINR } from "@/config/cartConfig";

interface CartBarProps {
  totalItems: number;
  totalAmount: number;
  onOpenCart: () => void;
}

export function CartBar({ totalItems, totalAmount, onOpenCart }: CartBarProps) {
  if (totalItems <= 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={onOpenCart}
          className="flex min-h-[60px] w-full items-center justify-between rounded-2xl bg-[#1C1917] px-5 py-3 text-[#FBF7F0] shadow-xl shadow-[#1C1917]/25 ring-1 ring-white/10 transition-transform hover:bg-[#292524] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C83E2B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0]"
        >
          <span className="font-display text-[17px] font-extrabold tracking-[-0.01em] tabular-nums">
            View Order ({totalItems}) • {formatINR(totalAmount)}
          </span>

          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C83E2B] text-[#FBF7F0]">
            <ArrowRight className="h-5 w-5 stroke-[2.5]" />
          </span>
        </button>
      </div>
    </div>
  );
}
