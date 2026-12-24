"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCircle2,
  ChefHat,
  Delete,
  Flame,
  Info,
  Lock,
  LogOut,
  Phone,
  Settings2,
  Trash2,
} from "lucide-react";
import { cartConfig, formatINR } from "@/config/cartConfig";
import { BrandMark } from "@/components/BrandMark";
import { DietaryBadge } from "@/components/DietaryBadge";
import { formatOrderTimeIST } from "@/lib/order";
import {
  STORE_SYNC_EVENT,
  STORAGE_KEYS,
  loadOrderLog,
  loadOwnerSessionToken,
  loadOwnerUnlocked,
  removeOrderFromLog,
  saveOrderLog,
  saveOwnerSessionToken,
  saveOwnerUnlocked,
  updateOrderInLog,
} from "@/lib/storage";
import {
  clearRemoteCompletedOrders,
  deleteRemoteOrder,
  fetchRemoteOrders,
  ownerLoginRemote,
  ownerLogoutRemote,
  updateRemoteOrder,
} from "@/lib/supabaseRest";

const PIN_LENGTH = 6;
import type { OrderKitchenStatus, OrderRecord } from "@/types/momo";

type StatusFilter = "all" | OrderKitchenStatus;

const FILTER_TABS: readonly { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "preparing", label: "Preparing" },
  { id: "ready", label: "Ready" },
  { id: "completed", label: "Completed" },
];

const STATUS_BADGE: Record<
  OrderKitchenStatus,
  { label: string; className: string }
> = {
  new: {
    label: "NEW",
    className: "border-[#C83E2B]/30 bg-[#FFF5F3] text-[#C83E2B]",
  },
  preparing: {
    label: "PREPARING",
    className: "border-[#D97706]/35 bg-[#FEF3C7] text-[#92400E]",
  },
  ready: {
    label: "READY",
    className: "border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D]",
  },
  completed: {
    label: "DONE",
    className: "border-[#D5C9B8] bg-[#F2EBE0] text-[#6B6258]",
  },
};

function playKitchenChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1175, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore autoplay-blocked audio errors silently
  }
}

export function AdminOrdersClient() {
  const [hydrated, setHydrated] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const prevCountRef = useRef<number | null>(null);

  const syncOrders = useCallback(
    async (playAlertOnNew: boolean) => {
      const sessionToken = loadOwnerSessionToken();
      if (!sessionToken) return;
      const res = await fetchRemoteOrders(sessionToken);
      if (!res) return;
      if (res.unauthorized) {
        saveOwnerUnlocked(false);
        setUnlocked(false);
        setError("Session expired — please sign in again.");
        return;
      }
      const next = res.orders;
      if (
        playAlertOnNew &&
        soundEnabled &&
        prevCountRef.current !== null &&
        next.length > prevCountRef.current
      ) {
        playKitchenChime();
      }
      prevCountRef.current = next.length;
      setOrders(next);
    },
    [soundEnabled]
  );

  useEffect(() => {
    const hasSession = loadOwnerUnlocked() && Boolean(loadOwnerSessionToken());
    setUnlocked(hasSession);
    if (hasSession) {
      void syncOrders(false);
    } else {
      setOrders(loadOrderLog());
    }
    setHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === STORAGE_KEYS.orderLog) {
        void syncOrders(true);
      }
    };

    const handleCustom = () => {
      void syncOrders(true);
    };

    const intervalId = window.setInterval(() => {
      if (!document.hidden && loadOwnerSessionToken()) {
        void syncOrders(true);
      }
    }, 8000);

    window.addEventListener("storage", handleStorage);
    window.addEventListener(STORE_SYNC_EVENT, handleCustom);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(STORE_SYNC_EVENT, handleCustom);
    };
  }, [syncOrders]);

  const submitPin = async (candidate: string) => {
    const res = await ownerLoginRemote(candidate);
    if (res.ok && res.sessionToken) {
      saveOwnerSessionToken(res.sessionToken);
      saveOwnerUnlocked(true);
      setUnlocked(true);
      setError("");
      setPin("");
      void syncOrders(false);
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
                  void syncOrders(false);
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
  }, [unlocked, syncOrders]);

  const handleStatusChange = (
    order: OrderRecord,
    nextStatus: OrderKitchenStatus
  ) => {
    const sessionToken = loadOwnerSessionToken();
    if (order.dbId && sessionToken) {
      setOrders((prev) =>
        prev.map((o) =>
          o.dbId === order.dbId ? { ...o, kitchenStatus: nextStatus } : o
        )
      );
      void updateRemoteOrder(sessionToken, order.dbId, {
        kitchenStatus: nextStatus,
      });
    } else {
      const updated = updateOrderInLog(order.token, order.createdAt, {
        kitchenStatus: nextStatus,
      });
      prevCountRef.current = updated.length;
      setOrders(updated);
    }
  };

  const handleMarkPaid = (order: OrderRecord) => {
    const status = "UPI Payment Marked Paid (Verify at Cart)" as const;
    const sessionToken = loadOwnerSessionToken();
    if (order.dbId && sessionToken) {
      setOrders((prev) =>
        prev.map((o) =>
          o.dbId === order.dbId ? { ...o, paymentStatus: status } : o
        )
      );
      void updateRemoteOrder(sessionToken, order.dbId, { paymentStatus: status });
    } else {
      const updated = updateOrderInLog(order.token, order.createdAt, {
        paymentStatus: status,
      });
      prevCountRef.current = updated.length;
      setOrders(updated);
    }
  };

  const handleDeleteOrder = (order: OrderRecord) => {
    const sessionToken = loadOwnerSessionToken();
    if (order.dbId && sessionToken) {
      setOrders((prev) => {
        const next = prev.filter((o) => o.dbId !== order.dbId);
        prevCountRef.current = next.length;
        return next;
      });
      void deleteRemoteOrder(sessionToken, order.dbId);
    } else {
      const updated = removeOrderFromLog(order.token, order.createdAt);
      prevCountRef.current = updated.length;
      setOrders(updated);
    }
  };

  const handleClearCompleted = () => {
    const sessionToken = loadOwnerSessionToken();
    const remaining = orders.filter(
      (entry) => (entry.kitchenStatus ?? "new") !== "completed"
    );
    saveOrderLog(remaining);
    prevCountRef.current = remaining.length;
    setOrders(remaining);
    setConfirmClearAll(false);
    if (sessionToken) {
      void clearRemoteCompletedOrders(sessionToken);
    }
  };

  const stats = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: orders.length,
      new: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
    };
    let revenue = 0;
    for (const order of orders) {
      const status = order.kitchenStatus ?? "new";
      counts[status] += 1;
      revenue += order.totalAmount;
    }
    return {
      counts,
      active: counts.new + counts.preparing + counts.ready,
      revenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;
    return orders.filter((order) => (order.kitchenStatus ?? "new") === filter);
  }, [orders, filter]);

  if (!unlocked) {
    return (
      <main className="flex min-h-dvh flex-col bg-[#FBF7F0] px-4 py-6">
        <div className="mx-auto w-full max-w-sm">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-[14px] font-semibold text-[#1C1917] transition hover:bg-[#F2EBE0] active:scale-[0.98]"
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
              Live Orders Admin
            </h1>
            <p className="mt-1 text-center text-[14px] text-[#4F473F]">
              Enter your 6-digit PIN to view orders
            </p>

            <div className="mt-6 flex items-center justify-center gap-3">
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
                className="mt-3 text-center text-[13.5px] font-bold text-[#C83E2B]"
                role="alert"
              >
                {error}
              </p>
            )}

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
                className="flex min-h-[56px] items-center justify-center rounded-2xl border border-[#E8DFD1] bg-white text-[13.5px] font-semibold text-[#6B6258] transition hover:text-[#1C1917] active:scale-[0.96]"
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
                onClick={() => {
                  setPin((prev) => prev.slice(0, -1));
                  setError("");
                }}
                aria-label="Delete last digit"
                className="flex min-h-[56px] items-center justify-center rounded-2xl border border-[#E8DFD1] bg-white text-[#1C1917] transition hover:bg-[#C83E2B]/10 hover:text-[#C83E2B] active:scale-[0.96]"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#FBF7F0] pb-16">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-20 border-b border-[#E8DFD1] bg-[#FBF7F0]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C83E2B]">
                Separate Kitchen Board
              </p>
              <h1 className="font-display text-[19px] font-extrabold leading-none tracking-[-0.02em] text-[#1C1917]">
                Live Orders Admin
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-[13px] font-bold transition active:scale-[0.98] ${
                soundEnabled
                  ? "border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D]"
                  : "border-[#E8DFD1] bg-white text-[#6B6258]"
              }`}
            >
              {soundEnabled ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {soundEnabled ? "Bell On" : "Muted"}
              </span>
            </button>

            <Link
              href="/owner"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-white px-3 text-[13px] font-bold text-[#1C1917] transition hover:border-[#1C1917]/40 active:scale-[0.98]"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Controls</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                const token = loadOwnerSessionToken();
                if (token) void ownerLogoutRemote(token);
                setUnlocked(false);
                saveOwnerUnlocked(false);
                setPin("");
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-white px-3 text-[13px] font-bold text-[#6B6258] transition hover:text-[#1C1917] active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-5 px-4 pt-5">
        {/* Live Supabase Sync Banner */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#15803D]/25 bg-[#F0FDF4] px-4 py-3 text-[13.5px] leading-snug text-[#14532D]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
          <p>
            <strong>Connected to Supabase Live Sync:</strong> Orders from
            customers&apos; phones appear here every 8 seconds (PIN verified on
            the server). Storefront remains static HTML for sub-second QR loads.
          </p>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-4">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6B6258]">
              Active Queue
            </p>
            <p className="font-display mt-1 text-[28px] font-extrabold leading-none text-[#C83E2B] tabular-nums">
              {stats.active}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-4">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6B6258]">
              New Tickets
            </p>
            <p className="font-display mt-1 text-[28px] font-extrabold leading-none text-[#1C1917] tabular-nums">
              {stats.counts.new}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-4">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6B6258]">
              Completed
            </p>
            <p className="font-display mt-1 text-[28px] font-extrabold leading-none text-[#15803D] tabular-nums">
              {stats.counts.completed}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-4">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6B6258]">
              Total Value
            </p>
            <p className="font-display mt-1 text-[28px] font-extrabold leading-none text-[#1C1917] tabular-nums">
              {formatINR(stats.revenue)}
            </p>
          </div>
        </div>

        {/* Status Filter Strip + Clear Done */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Filter orders by status"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-bold transition active:scale-[0.98] ${
                    active
                      ? "bg-[#1C1917] text-[#FBF7F0]"
                      : "border border-[#E8DFD1] bg-white text-[#4F473F] hover:text-[#1C1917]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[11px] opacity-80 tabular-nums">
                    {stats.counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </nav>

          {stats.counts.completed > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E8DFD1] bg-white px-3 text-[13px] font-semibold text-[#6B6258] transition hover:text-[#C83E2B]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Done</span>
            </button>
          )}

          {confirmClearAll && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClearCompleted}
                className="min-h-[42px] rounded-xl bg-[#C83E2B] px-3 text-[13px] font-bold text-white"
              >
                Confirm Clear ({stats.counts.completed})
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="min-h-[42px] rounded-xl border border-[#E8DFD1] bg-white px-3 text-[13px] font-semibold text-[#4F473F]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Orders List */}
        {!hydrated ? (
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-8 text-center text-[15px] font-medium text-[#6B6258]">
            Loading live orders…
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D9CFC0] bg-white p-10 text-center">
            <ChefHat className="mx-auto h-9 w-9 text-[#BFB4A7]" />
            <p className="font-display mt-3 text-[19px] font-bold text-[#1C1917]">
              No orders in this queue yet
            </p>
            <p className="mt-1 text-[14.5px] text-[#6B6258]">
              Open the{" "}
              <Link
                href="/"
                className="font-bold text-[#C83E2B] underline underline-offset-4"
              >
                menu storefront
              </Link>{" "}
              in another tab and place a test order to watch it pop in here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredOrders.map((order) => {
              const status: OrderKitchenStatus = order.kitchenStatus ?? "new";
              const badge = STATUS_BADGE[status];
              const isPaid = order.paymentStatus.includes("Marked Paid");
              const timeStr = formatOrderTimeIST(order.createdAt);

              return (
                <article
                  key={`${order.token}_${order.createdAt}`}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8DFD1] bg-white p-4"
                >
                  <div>
                    {/* Ticket Header */}
                    <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#E8DFD1] pb-3">
                      <div>
                        <p className="font-display text-[30px] font-extrabold leading-none tracking-[-0.03em] text-[#1C1917] tabular-nums">
                          {order.token}
                        </p>
                        <p className="mt-1 font-mono text-[11px] font-medium text-[#6B6258] tabular-nums">
                          {timeStr || "Just now"} • ~{order.waitTimeMins}m wait
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wider ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            isPaid
                              ? "bg-[#F0FDF4] text-[#15803D]"
                              : order.paymentMethod === "upi"
                                ? "bg-[#FEF3C7] text-[#92400E]"
                                : "bg-[#F2EBE0] text-[#4F473F]"
                          }`}
                        >
                          {isPaid
                            ? "PAID"
                            : order.paymentMethod === "upi"
                              ? "UPI PENDING"
                              : "CASH AT CART"}
                        </span>
                      </div>
                    </div>

                    {/* Items */}
                    <ul className="my-3 space-y-1.5">
                      {order.items.map((item) => (
                        <li
                          key={item.key}
                          className="flex items-center justify-between gap-2 text-[14.5px]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <DietaryBadge isVeg={item.isVeg} />
                            <span className="truncate font-semibold text-[#1C1917]">
                              <strong className="font-mono tabular-nums">
                                {item.quantity}x
                              </strong>{" "}
                              {item.name}
                              {item.variantLabel
                                ? ` (${item.variantLabel})`
                                : ""}
                            </span>
                          </div>
                          <span className="font-display shrink-0 font-bold text-[#1C1917] tabular-nums">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* Spice + Total + Optional Customer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#E8DFD1] pt-2.5 text-[13.5px]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#C83E2B]">
                        <Flame className="h-3.5 w-3.5 fill-[#C83E2B]" />
                        {order.spiceLevel}
                      </span>
                      <span className="font-display text-[19px] font-extrabold text-[#1C1917] tabular-nums">
                        {formatINR(order.totalAmount)}
                      </span>
                    </div>

                    {(order.customerName || order.customerPhone) && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FBF7F0] px-3 py-2 text-[13px] text-[#4F473F]">
                        <span className="font-semibold text-[#1C1917]">
                          {order.customerName ?? "Guest"}
                        </span>
                        {order.customerPhone && (
                          <a
                            href={`tel:+91${order.customerPhone}`}
                            className="inline-flex items-center gap-1 font-mono font-bold text-[#15803D]"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {order.customerPhone}
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-1">
                    {status === "new" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "preparing")}
                        className="min-h-[44px] flex-1 rounded-xl bg-[#D97706] px-3 text-[13.5px] font-bold text-white transition active:scale-[0.98]"
                      >
                        Start Preparing
                      </button>
                    )}
                    {status === "preparing" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "ready")}
                        className="min-h-[44px] flex-1 rounded-xl bg-[#15803D] px-3 text-[13.5px] font-bold text-white transition active:scale-[0.98]"
                      >
                        Mark Ready
                      </button>
                    )}
                    {status === "ready" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(order, "completed")}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] px-3 text-[13.5px] font-bold text-[#FBF7F0] transition active:scale-[0.98]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Complete</span>
                      </button>
                    )}
                    {!isPaid && status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(order)}
                        className="min-h-[44px] rounded-xl border border-[#15803D]/35 bg-[#F0FDF4] px-3 text-[13px] font-bold text-[#15803D] transition active:scale-[0.98]"
                      >
                        Mark Paid
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(order)}
                      aria-label={`Delete order ${order.token}`}
                      className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#E8DFD1] bg-white text-[#6B6258] transition hover:border-[#C83E2B]/40 hover:text-[#C83E2B] active:scale-[0.96]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="pt-2 text-center">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-semibold text-[#6B6258] transition hover:text-[#1C1917]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Customer Menu</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
