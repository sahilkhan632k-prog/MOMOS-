"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Delete,
  Lock,
  LogOut,
  Power,
  RotateCcw,
  Store,
} from "lucide-react";
import { cartConfig, formatINR } from "@/config/cartConfig";
import { BrandMark } from "@/components/BrandMark";
import { DietaryBadge } from "@/components/DietaryBadge";
import { useCartStore } from "@/hooks/useCartStore";
import {
  loadOwnerSessionToken,
  loadOwnerUnlocked,
  saveOwnerSessionToken,
  saveOwnerUnlocked,
} from "@/lib/storage";
import { ownerLoginRemote, ownerLogoutRemote } from "@/lib/supabaseRest";

const PIN_LENGTH = 6;

const WAIT_PRESETS = [5, 10, 15, 20] as const;
const REOPEN_PRESETS = [
  "We'll be back very soon!",
  "Opening at 4:00 PM today!",
  "Opening tomorrow at 4:00 PM!",
] as const;

export function OwnerPanelClient() {
  const {
    hydrated,
    ownerOverrides,
    setStoreOpen,
    setReopenMessage,
    setWaitTime,
    toggleItemSoldOut,
    resetAllOwnerSettings,
  } = useCartStore();

  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    setUnlocked(loadOwnerUnlocked() && Boolean(loadOwnerSessionToken()));
  }, []);

  const flashSaved = (message: string) => {
    setSavedToast(message);
    window.setTimeout(() => {
      setSavedToast((curr) => (curr === message ? null : curr));
    }, 1800);
  };

  const submitPin = async (candidate: string) => {
    const res = await ownerLoginRemote(candidate);
    if (res.ok && res.sessionToken) {
      saveOwnerSessionToken(res.sessionToken);
      saveOwnerUnlocked(true);
      setUnlocked(true);
      setError("");
      setPin("");
    } else {
      setError(res.error || "Incorrect PIN. Try again.");
      setPin("");
    }
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= PIN_LENGTH) return;
    const next = pin + digit;
    setPin(next);
    setError("");
    if (next.length === PIN_LENGTH) {
      window.setTimeout(() => {
        void submitPin(next);
      }, 100);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError("");
  };

  useEffect(() => {
    if (unlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        setPin((prev) => {
          if (prev.length >= PIN_LENGTH) return prev;
          const next = prev + e.key;
          setError("");
          if (next.length === PIN_LENGTH) {
            window.setTimeout(() => {
              void ownerLoginRemote(next).then((res) => {
                if (res.ok && res.sessionToken) {
                  saveOwnerSessionToken(res.sessionToken);
                  saveOwnerUnlocked(true);
                  setUnlocked(true);
                  setError("");
                  setPin("");
                } else {
                  setError(res.error || "Incorrect PIN. Try again.");
                  setPin("");
                }
              });
            }, 100);
          }
          return next;
        });
      } else if (e.key === "Backspace") {
        setPin((prev) => prev.slice(0, -1));
        setError("");
      } else if (e.key === "Escape") {
        setPin("");
        setError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [unlocked]);

  const handleLock = () => {
    const token = loadOwnerSessionToken();
    if (token) void ownerLogoutRemote(token);
    setUnlocked(false);
    saveOwnerUnlocked(false);
    setPin("");
  };

  const soldOutCount = Object.values(ownerOverrides.soldOutIds).filter(
    Boolean
  ).length;

  // PIN Gate Screen
  if (!unlocked) {
    return (
      <main className="flex min-h-dvh flex-col bg-[#FBF7F0] px-4 py-6">
        <div className="mx-auto w-full max-w-sm">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-[13.5px] font-semibold text-[#1C1917] transition hover:bg-[#F2EBE0] active:scale-[0.98]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Menu</span>
          </Link>

          <div className="mt-6 rounded-3xl border border-[#E8DFD1] bg-white p-6">
            <div className="flex justify-center">
              <div className="relative">
                <BrandMark size="lg" />
                <span className="absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#1C1917] text-[#FBF7F0]">
                  <Lock className="h-3 w-3" />
                </span>
              </div>
            </div>

            <h1 className="font-display mt-4 text-center text-[24px] font-extrabold tracking-[-0.02em] text-[#1C1917]">
              Owner Panel
            </h1>
            <p className="mt-1 text-center text-[13px] text-[#6B6258]">
              Enter your 6-digit PIN for {cartConfig.brandName}
            </p>

            {/* PIN Dots */}
            <div
              className="mt-6 flex items-center justify-center gap-3"
              aria-label={`PIN entered: ${pin.length} of ${PIN_LENGTH} digits`}
            >
              {Array.from({ length: PIN_LENGTH }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border-2 transition-all ${
                    idx < pin.length
                      ? "scale-110 border-[#C83E2B] bg-[#C83E2B]"
                      : "border-[#D5C9B8] bg-[#FBF7F0]"
                  }`}
                />
              ))}
            </div>

            {error && (
              <p
                className="mt-3 text-center text-[13px] font-semibold text-[#C83E2B]"
                role="alert"
              >
                {error}
              </p>
            )}

            {/* Numeric Keypad */}
            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="font-display flex min-h-[56px] items-center justify-center rounded-2xl border border-[#E8DFD1] bg-[#FBF7F0] text-[22px] font-bold text-[#1C1917] transition hover:border-[#C83E2B]/40 hover:bg-white active:scale-[0.96]"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin("");
                  setError("");
                }}
                className="flex min-h-[56px] items-center justify-center rounded-2xl border border-[#E8DFD1] bg-white text-[13px] font-semibold text-[#6B6258] transition hover:text-[#1C1917] active:scale-[0.96]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigit("0")}
                className="font-display flex min-h-[56px] items-center justify-center rounded-2xl border border-[#E8DFD1] bg-[#FBF7F0] text-[22px] font-bold text-[#1C1917] transition hover:border-[#C83E2B]/40 hover:bg-white active:scale-[0.96]"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Delete last digit"
                className="flex min-h-[56px] items-center justify-center rounded-2xl border border-[#E8DFD1] bg-white text-[#1C1917] transition hover:bg-[#C83E2B]/10 hover:text-[#C83E2B] active:scale-[0.96]"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-5 text-center text-[11.5px] leading-relaxed text-[#6B6258]">
              PIN is verified directly by Supabase — never exposed to customers.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#FBF7F0] pb-16">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-20 border-b border-[#E8DFD1] bg-[#FBF7F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl px-2 text-[13.5px] font-semibold text-[#1C1917] transition hover:bg-[#F2EBE0] active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Menu</span>
            </Link>
            <div className="h-5 w-px bg-[#DFD5C7]" aria-hidden="true" />
            <div className="flex items-center gap-2">
              <BrandMark size="sm" />
              <h1 className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[#1C1917]">
                Owner Panel
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLock}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-white px-3 text-[12.5px] font-semibold text-[#6B6258] transition hover:text-[#1C1917] active:scale-[0.98]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        {!hydrated ? (
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-6 text-center text-[14px] font-medium text-[#6B6258]">
            Loading cart controls…
          </div>
        ) : (
          <>
            {/* Toast */}
            <div
              className={`fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#1C1917] px-4 py-2 text-[12.5px] font-semibold text-[#FBF7F0] shadow-xl transition-all ${
                savedToast
                  ? "translate-y-0 opacity-100"
                  : "pointer-events-none translate-y-4 opacity-0"
              }`}
              role="status"
              aria-live="polite"
            >
              {savedToast ?? ""}
            </div>

            {/* Live Store Open / Shut Down Business Control */}
            <section className="rounded-2xl border border-[#E8DFD1] bg-white p-5">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    ownerOverrides.isOpen
                      ? "bg-[#F0FDF4] text-[#15803D]"
                      : "bg-[#FFF5F3] text-[#C83E2B]"
                  }`}
                >
                  <Store className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-[18px] font-bold tracking-[-0.02em] text-[#1C1917]">
                    Shop Status
                  </h2>
                  <p className="text-[13.5px] text-[#4F473F]">
                    {ownerOverrides.isOpen
                      ? "Taking orders right now."
                      : "Shut down — customers see the closed cat screen."}
                  </p>
                </div>
              </div>

              {/* Big One-Tap Shut Down / Reopen Button */}
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !ownerOverrides.isOpen;
                  setStoreOpen(nextOpen);
                  flashSaved(
                    nextOpen
                      ? "Shop reopened — taking orders!"
                      : "Business shut down — closed screen active"
                  );
                }}
                className={`mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-[16px] font-extrabold transition-all active:scale-[0.98] ${
                  ownerOverrides.isOpen
                    ? "bg-[#C83E2B] text-[#FBF7F0] hover:bg-[#A93121]"
                    : "bg-[#15803D] text-white hover:bg-[#166534]"
                }`}
              >
                <Power className="h-5 w-5 stroke-[2.5]" />
                <span>
                  {ownerOverrides.isOpen
                    ? "Shut Down Business (Stop Orders)"
                    : "Reopen Business (Start Taking Orders)"}
                </span>
              </button>

              {/* Reopen Time / Message shown on the Cat Meme Screen */}
              <div className="mt-4 border-t border-dashed border-[#E8DFD1] pt-4">
                <label
                  htmlFor="reopen-msg"
                  className="mb-1.5 block text-[13.5px] font-bold text-[#1C1917]"
                >
                  Closed Screen Message{" "}
                  <span className="font-normal text-[#6B6258]">
                    (shown with cat meme)
                  </span>
                </label>
                <input
                  id="reopen-msg"
                  type="text"
                  maxLength={120}
                  value={ownerOverrides.reopenMessage ?? ""}
                  onChange={(e) => setReopenMessage(e.target.value)}
                  onBlur={() => flashSaved("Reopen message saved")}
                  placeholder="e.g. Opening at 4:00 PM today!"
                  className="min-h-[46px] w-full rounded-xl border border-[#DFD5C7] bg-[#FBF7F0] px-3.5 text-[14.5px] text-[#1C1917] placeholder:text-[#6B6258] focus:border-[#C83E2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/15"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {REOPEN_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReopenMessage(preset);
                        flashSaved("Reopen message updated");
                      }}
                      className="min-h-[36px] rounded-full border border-[#E8DFD1] bg-[#FBF7F0] px-3 text-[12px] font-semibold text-[#4F473F] transition hover:border-[#C83E2B]/40 hover:text-[#1C1917]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Wait Time Controls */}
            <section className="rounded-2xl border border-[#E8DFD1] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C83E2B]/10 text-[#C83E2B]">
                    <Clock className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-[18px] font-bold tracking-[-0.02em] text-[#1C1917]">
                      Estimated Wait Time
                    </h2>
                    <p className="text-[12.5px] text-[#6B6258]">
                      Range: 3–20 minutes
                    </p>
                  </div>
                </div>
                <span className="font-display rounded-xl bg-[#1C1917] px-3.5 py-2 text-[17px] font-extrabold text-[#FBF7F0] tabular-nums">
                  ~{ownerOverrides.waitTimeMins}m
                </span>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2">
                {WAIT_PRESETS.map((mins) => {
                  const active = ownerOverrides.waitTimeMins === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setWaitTime(mins);
                        flashSaved(`Wait time set to ~${mins} mins`);
                      }}
                      aria-pressed={active}
                      className={`font-display min-h-[44px] rounded-xl border text-[13.5px] font-bold tabular-nums transition-all active:scale-[0.98] ${
                        active
                          ? "border-[#C83E2B] bg-[#C83E2B] text-[#FBF7F0]"
                          : "border-[#E8DFD1] bg-[#FBF7F0] text-[#1C1917] hover:border-[#C83E2B]/40"
                      }`}
                    >
                      {mins} min
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label
                  htmlFor="wait-time-slider"
                  className="mb-1.5 flex items-center justify-between text-[12px] font-medium text-[#6B6258]"
                >
                  <span>Fine tune</span>
                  <span className="font-mono tabular-nums">
                    {ownerOverrides.waitTimeMins} mins
                  </span>
                </label>
                <input
                  id="wait-time-slider"
                  type="range"
                  min={3}
                  max={20}
                  step={1}
                  value={ownerOverrides.waitTimeMins}
                  onChange={(e) => setWaitTime(Number(e.target.value))}
                  onMouseUp={() =>
                    flashSaved(`Wait time set to ~${ownerOverrides.waitTimeMins} mins`)
                  }
                  onTouchEnd={() =>
                    flashSaved(`Wait time set to ~${ownerOverrides.waitTimeMins} mins`)
                  }
                  className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-[#EFE7DB] accent-[#C83E2B]"
                />
                <div className="mt-1 flex justify-between font-mono text-[10.5px] font-medium text-[#8E8275] tabular-nums">
                  <span>3m</span>
                  <span>10m</span>
                  <span>15m</span>
                  <span>20m</span>
                </div>
              </div>
            </section>

            {/* Menu Item Stock Toggles */}
            <section className="rounded-2xl border border-[#E8DFD1] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[18px] font-bold tracking-[-0.02em] text-[#1C1917]">
                    Menu Availability
                  </h2>
                  <p className="text-[12.5px] text-[#6B6258] tabular-nums">
                    {cartConfig.menuItems.length - soldOutCount} in stock ·{" "}
                    {soldOutCount} sold out
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetAllOwnerSettings();
                    flashSaved("Reset to cartConfig defaults");
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-[#FBF7F0] px-3 text-[12.5px] font-semibold text-[#6B6258] transition hover:text-[#1C1917] active:scale-[0.98]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="mt-4 divide-y divide-dashed divide-[#E8DFD1]">
                {cartConfig.menuItems.map((item) => {
                  const soldOut = Boolean(ownerOverrides.soldOutIds[item.id]);
                  const priceLabel = item.variants
                    ? item.variants
                        .map((v) => `${v.label} ${formatINR(v.price)}`)
                        .join(" / ")
                    : formatINR(item.basePrice ?? 0);

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <DietaryBadge isVeg={item.isVeg} />
                          <p
                            className={`font-display truncate text-[15px] font-bold ${
                              soldOut
                                ? "text-[#8E8275] line-through"
                                : "text-[#1C1917]"
                            }`}
                          >
                            {item.name}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#6B6258] tabular-nums">
                          {priceLabel}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          toggleItemSoldOut(item.id);
                          flashSaved(
                            soldOut
                              ? `${item.name} back In Stock`
                              : `${item.name} marked Sold Out`
                          );
                        }}
                        aria-pressed={soldOut}
                        className={`min-h-[42px] min-w-[96px] shrink-0 rounded-xl px-3 text-[12px] font-bold transition-all active:scale-[0.98] ${
                          soldOut
                            ? "border border-[#D5C9B8] bg-[#EDE5D8] text-[#6B6258]"
                            : "border border-[#15803D]/25 bg-[#F0FDF4] text-[#15803D]"
                        }`}
                      >
                        {soldOut ? "Sold Out" : "In Stock"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <p className="px-2 text-center text-[11.5px] leading-relaxed text-[#6B6258]">
              Live changes sync across all customers&apos; phones via Supabase
              (PIN verified on the server).
            </p>
          </>
        )}
      </div>
    </main>
  );
}
