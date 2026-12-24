import { cartConfig } from "@/config/cartConfig";
import { getISTDateKey, formatTokenNumber } from "@/lib/order";
import type { CartLineItem, OrderRecord, OwnerOverrides } from "@/types/momo";

export const STORAGE_KEYS = {
  cart: "momocart_v1_cart",
  activeOrder: "momocart_v1_active_order",
  orderLog: "momocart_v1_order_log",
  ownerOverrides: "momocart_v1_owner_overrides",
  tokenSeq: "momocart_v1_token_seq",
  ownerUnlocked: "momocart_v1_owner_unlocked",
  ownerSessionToken: "momocart_v1_owner_session_token",
} as const;

export const STORE_SYNC_EVENT = "momocart-v1-sync";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readJson<T>(key: string): T | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(STORE_SYNC_EVENT, { detail: { key } }));
  } catch {
    // Ignore quota or private-mode write errors gracefully
  }
}

function removeKey(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent(STORE_SYNC_EVENT, { detail: { key } }));
  } catch {
    // Ignore storage removal errors
  }
}

export function getDefaultOwnerOverrides(): OwnerOverrides {
  const soldOutIds: Record<string, boolean> = {};
  for (const item of cartConfig.menuItems) {
    if (!item.inStock) {
      soldOutIds[item.id] = true;
    }
  }
  return {
    isOpen: cartConfig.defaultStatus.isOpen,
    waitTimeMins: cartConfig.defaultStatus.waitTimeMins,
    reopenMessage: cartConfig.defaultReopenMessage,
    soldOutIds,
    updatedAt: new Date().toISOString(),
  };
}

export function loadCart(): CartLineItem[] {
  const parsed = readJson<CartLineItem[]>(STORAGE_KEYS.cart);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry) =>
      entry &&
      typeof entry.key === "string" &&
      typeof entry.itemId === "string" &&
      typeof entry.name === "string" &&
      typeof entry.price === "number" &&
      typeof entry.quantity === "number" &&
      entry.quantity > 0
  );
}

export function saveCart(items: CartLineItem[]): void {
  writeJson(STORAGE_KEYS.cart, items);
}

export function clearStoredCart(): void {
  removeKey(STORAGE_KEYS.cart);
}

export function loadActiveOrder(): OrderRecord | null {
  const parsed = readJson<OrderRecord>(STORAGE_KEYS.activeOrder);
  if (!parsed || typeof parsed.token !== "string" || !Array.isArray(parsed.items)) {
    return null;
  }
  return parsed;
}

export function saveActiveOrder(order: OrderRecord): void {
  writeJson(STORAGE_KEYS.activeOrder, order);
}

export function clearActiveOrder(): void {
  removeKey(STORAGE_KEYS.activeOrder);
}

/** Reads the local order history list shown inside the separate /admin portal */
export function loadOrderLog(): OrderRecord[] {
  const parsed = readJson<OrderRecord[]>(STORAGE_KEYS.orderLog);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (entry) => entry && typeof entry.token === "string" && Array.isArray(entry.items)
  );
}

export function saveOrderLog(orders: OrderRecord[]): void {
  writeJson(STORAGE_KEYS.orderLog, orders.slice(0, 100));
}

export function appendOrderToLog(order: OrderRecord): void {
  const current = loadOrderLog();
  const nextEntry: OrderRecord = {
    ...order,
    kitchenStatus: order.kitchenStatus ?? "new",
  };
  const deduped = current.filter(
    (entry) => !(entry.token === order.token && entry.createdAt === order.createdAt)
  );
  saveOrderLog([nextEntry, ...deduped]);
}

export function updateOrderInLog(
  token: string,
  createdAt: string,
  patch: Partial<OrderRecord>
): OrderRecord[] {
  const next = loadOrderLog().map((entry) =>
    entry.token === token && entry.createdAt === createdAt
      ? { ...entry, ...patch }
      : entry
  );
  saveOrderLog(next);
  return next;
}

export function removeOrderFromLog(token: string, createdAt: string): OrderRecord[] {
  const next = loadOrderLog().filter(
    (entry) => !(entry.token === token && entry.createdAt === createdAt)
  );
  saveOrderLog(next);
  return next;
}

export function loadOwnerOverrides(): OwnerOverrides {
  const fallback = getDefaultOwnerOverrides();
  const parsed = readJson<Partial<OwnerOverrides>>(STORAGE_KEYS.ownerOverrides);
  if (!parsed) return fallback;

  const waitTime =
    typeof parsed.waitTimeMins === "number" &&
    Number.isFinite(parsed.waitTimeMins)
      ? Math.min(20, Math.max(3, Math.round(parsed.waitTimeMins)))
      : fallback.waitTimeMins;

  return {
    isOpen: typeof parsed.isOpen === "boolean" ? parsed.isOpen : fallback.isOpen,
    waitTimeMins: waitTime,
    reopenMessage:
      typeof parsed.reopenMessage === "string" && parsed.reopenMessage.trim()
        ? parsed.reopenMessage.trim().slice(0, 120)
        : fallback.reopenMessage,
    soldOutIds:
      parsed.soldOutIds && typeof parsed.soldOutIds === "object"
        ? parsed.soldOutIds
        : fallback.soldOutIds,
    updatedAt:
      typeof parsed.updatedAt === "string" ? parsed.updatedAt : fallback.updatedAt,
  };
}

export function saveOwnerOverrides(overrides: OwnerOverrides): void {
  writeJson(STORAGE_KEYS.ownerOverrides, {
    ...overrides,
    updatedAt: new Date().toISOString(),
  });
}

export function resetOwnerOverrides(): OwnerOverrides {
  removeKey(STORAGE_KEYS.ownerOverrides);
  return getDefaultOwnerOverrides();
}

interface TokenCounterState {
  dateKey: string;
  seq: number;
}

/**
 * Generates a daily-style 3-digit token (starting around T-104 on a fresh day
 * for an authentic busy Delhi cart feel, then incrementing sequentially).
 */
export function nextOrderToken(): string {
  const today = getISTDateKey();
  const current = readJson<TokenCounterState>(STORAGE_KEYS.tokenSeq);

  let nextSeq: number;
  if (current && current.dateKey === today && typeof current.seq === "number") {
    nextSeq = current.seq + 1;
  } else {
    // Deterministic-friendly starting range 101–129 for first token of the day
    nextSeq = 104;
  }

  writeJson<TokenCounterState>(STORAGE_KEYS.tokenSeq, {
    dateKey: today,
    seq: nextSeq,
  });

  return formatTokenNumber(nextSeq);
}

export function loadOwnerUnlocked(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.ownerUnlocked) === "1";
  } catch {
    return false;
  }
}

export function saveOwnerUnlocked(unlocked: boolean): void {
  if (!isBrowser()) return;
  try {
    if (unlocked) {
      window.sessionStorage.setItem(STORAGE_KEYS.ownerUnlocked, "1");
    } else {
      window.sessionStorage.removeItem(STORAGE_KEYS.ownerUnlocked);
      window.sessionStorage.removeItem(STORAGE_KEYS.ownerSessionToken);
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

export function saveOwnerSessionToken(token: string): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.ownerSessionToken, token);
  } catch {
    // Ignore sessionStorage errors
  }
}

export function loadOwnerSessionToken(): string {
  if (!isBrowser()) return "";
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.ownerSessionToken) ?? "";
  } catch {
    return "";
  }
}
