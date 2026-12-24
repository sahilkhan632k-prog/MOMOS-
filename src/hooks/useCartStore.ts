"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { cartConfig } from "@/config/cartConfig";
import { getCartTotals, makeCartKey } from "@/lib/order";
import {
  STORE_SYNC_EVENT,
  STORAGE_KEYS,
  appendOrderToLog,
  clearActiveOrder,
  clearStoredCart,
  getDefaultOwnerOverrides,
  loadActiveOrder,
  loadCart,
  loadOwnerOverrides,
  loadOwnerSessionToken,
  nextOrderToken,
  resetOwnerOverrides,
  saveActiveOrder,
  saveCart,
  saveOwnerOverrides,
  updateOrderInLog,
} from "@/lib/storage";
import {
  fetchRemoteShopStatus,
  markRemoteUpiPaid,
  submitRemoteOrder,
  updateRemoteShopStatus,
} from "@/lib/supabaseRest";
import { sanitizeCustomerName } from "@/lib/validation";
import type {
  CartLineItem,
  MenuItem,
  MenuVariant,
  OrderRecord,
  OwnerOverrides,
  PaymentMethod,
  SpiceLevel,
} from "@/types/momo";

interface PlaceOrderPayload {
  spiceLevel: SpiceLevel;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
}

export function useCartStore() {
  const [hydrated, setHydrated] = useState(false);
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [ownerOverrides, setOwnerOverrides] = useState<OwnerOverrides>(() =>
    getDefaultOwnerOverrides()
  );

  // Sync from localStorage on mount and across tabs/routes
  useEffect(() => {
    const syncAll = () => {
      setCart(loadCart());
      setActiveOrder(loadActiveOrder());
      setOwnerOverrides(loadOwnerOverrides());
      setHydrated(true);
    };

    syncAll();

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || Object.values(STORAGE_KEYS).includes(event.key as never)) {
        syncAll();
      }
    };

    const handleCustomSync = () => {
      syncAll();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(STORE_SYNC_EVENT, handleCustomSync);

    // Non-blocking background sync with Supabase so the static page still opens in <1s
    let cancelled = false;
    const syncRemoteStatus = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const remote = await fetchRemoteShopStatus();
      if (!remote || cancelled) return;
      saveOwnerOverrides(remote);
      setOwnerOverrides(remote);
    };

    void syncRemoteStatus();
    const intervalId = window.setInterval(() => {
      void syncRemoteStatus();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(STORE_SYNC_EVENT, handleCustomSync);
    };
  }, []);

  const isItemSoldOut = useCallback(
    (itemId: string): boolean => {
      return Boolean(ownerOverrides.soldOutIds[itemId]);
    },
    [ownerOverrides.soldOutIds]
  );

  const getItemQuantity = useCallback(
    (itemId: string, variantId?: string): number => {
      const key = makeCartKey(itemId, variantId);
      return cart.find((entry) => entry.key === key)?.quantity ?? 0;
    },
    [cart]
  );

  const getItemTotalQuantity = useCallback(
    (itemId: string): number => {
      return cart
        .filter((entry) => entry.itemId === itemId)
        .reduce((sum, entry) => sum + entry.quantity, 0);
    },
    [cart]
  );

  const persistCart = useCallback((next: CartLineItem[]) => {
    setCart(next);
    saveCart(next);
  }, []);

  const addItem = useCallback(
    (item: MenuItem, variant?: MenuVariant) => {
      if (ownerOverrides.soldOutIds[item.id]) return;

      const price = variant ? variant.price : (item.basePrice ?? 0);
      const isVeg = variant && typeof variant.isVeg === "boolean" ? variant.isVeg : item.isVeg;
      const key = makeCartKey(item.id, variant?.id);

      const current = loadCart();
      const existingIndex = current.findIndex((entry) => entry.key === key);
      const next =
        existingIndex >= 0
          ? current.map((entry, idx) =>
              idx === existingIndex
                ? { ...entry, quantity: Math.min(99, entry.quantity + 1) }
                : entry
            )
          : [
              ...current,
              {
                key,
                itemId: item.id,
                name: item.name,
                variantId: variant?.id,
                variantLabel: variant?.label,
                price,
                quantity: 1,
                isVeg,
              },
            ];
      persistCart(next);
    },
    [ownerOverrides.soldOutIds, persistCart]
  );

  const decrementItem = useCallback(
    (itemId: string, variantId?: string) => {
      const key = makeCartKey(itemId, variantId);
      const next = loadCart()
        .map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity - 1 } : entry
        )
        .filter((entry) => entry.quantity > 0);
      persistCart(next);
    },
    [persistCart]
  );

  const incrementLineByKey = useCallback(
    (key: string) => {
      const next = loadCart().map((entry) =>
        entry.key === key
          ? { ...entry, quantity: Math.min(99, entry.quantity + 1) }
          : entry
      );
      persistCart(next);
    },
    [persistCart]
  );

  const decrementLineByKey = useCallback(
    (key: string) => {
      const next = loadCart()
        .map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity - 1 } : entry
        )
        .filter((entry) => entry.quantity > 0);
      persistCart(next);
    },
    [persistCart]
  );

  const removeLineByKey = useCallback(
    (key: string) => {
      const next = loadCart().filter((entry) => entry.key !== key);
      persistCart(next);
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    clearStoredCart();
  }, []);

  const placeOrder = useCallback(
    (payload: PlaceOrderPayload): OrderRecord | null => {
      const availableItems = cart.filter((entry) => !ownerOverrides.soldOutIds[entry.itemId]);
      if (availableItems.length === 0) return null;

      const { totalItems, totalAmount } = getCartTotals(availableItems);
      const token = nextOrderToken();
      const cleanName = sanitizeCustomerName(payload.customerName);
      const cleanPhone = payload.customerPhone.replace(/\D/g, "").slice(0, 10);

      const order: OrderRecord = {
        token,
        items: availableItems,
        totalAmount,
        totalItems,
        spiceLevel: payload.spiceLevel,
        customerName: cleanName || undefined,
        customerPhone: cleanPhone.length === 10 ? cleanPhone : undefined,
        paymentMethod: payload.paymentMethod,
        paymentStatus:
          payload.paymentMethod === "upi"
            ? "Pending UPI Payment"
            : "Pay at Cart (Cash / QR)",
        kitchenStatus: "new",
        waitTimeMins: ownerOverrides.waitTimeMins,
        createdAt: new Date().toISOString(),
        delhiLandmark: cartConfig.delhiLandmark,
      };

      saveActiveOrder(order);
      appendOrderToLog(order);
      setActiveOrder(order);
      setCart([]);
      clearStoredCart();

      // Authoritative server-side order creation: assigns unique daily token + verifies prices!
      void submitRemoteOrder(order).then((res) => {
        if (res.order) {
          saveActiveOrder(res.order);
          appendOrderToLog(res.order);
          setActiveOrder(res.order);
        }
      });
      return order;
    },
    [cart, ownerOverrides.soldOutIds, ownerOverrides.waitTimeMins]
  );

  const markOrderUpiPaid = useCallback(() => {
    const prev = loadActiveOrder();
    if (!prev || prev.paymentMethod !== "upi") return;
    const status = "UPI Payment Marked Paid (Verify at Cart)" as const;
    const updated: OrderRecord = {
      ...prev,
      paymentStatus: status,
    };
    saveActiveOrder(updated);
    updateOrderInLog(prev.token, prev.createdAt, { paymentStatus: status });
    setActiveOrder(updated);
    if (prev.dbId) {
      void markRemoteUpiPaid(prev.dbId, prev.token);
    }
  }, []);

  const dismissActiveOrder = useCallback(() => {
    setActiveOrder(null);
    clearActiveOrder();
  }, []);

  // Owner controls (updates local state immediately + persists securely to Supabase with PIN)
  const setStoreOpen = useCallback((isOpen: boolean, reopenMessage?: string) => {
    const current = loadOwnerOverrides();
    const trimmedMsg =
      reopenMessage !== undefined
        ? reopenMessage.trim().slice(0, 120) || cartConfig.defaultReopenMessage
        : current.reopenMessage;
    const next: OwnerOverrides = {
      ...current,
      isOpen,
      reopenMessage: trimmedMsg,
      updatedAt: new Date().toISOString(),
    };
    saveOwnerOverrides(next);
    setOwnerOverrides(next);

    const sessionToken = loadOwnerSessionToken();
    if (sessionToken) {
      void updateRemoteShopStatus(sessionToken, {
        isOpen,
        reopenMessage: reopenMessage !== undefined ? trimmedMsg : undefined,
      });
    }
  }, []);

  const setReopenMessage = useCallback((reopenMessage: string) => {
    const current = loadOwnerOverrides();
    const trimmed = reopenMessage.trim().slice(0, 120);
    const next: OwnerOverrides = {
      ...current,
      reopenMessage: trimmed,
      updatedAt: new Date().toISOString(),
    };
    saveOwnerOverrides(next);
    setOwnerOverrides(next);

    const sessionToken = loadOwnerSessionToken();
    if (sessionToken && trimmed) {
      void updateRemoteShopStatus(sessionToken, { reopenMessage: trimmed });
    }
  }, []);

  const setWaitTime = useCallback((mins: number) => {
    const clamped = Math.min(20, Math.max(3, Math.round(mins)));
    const next: OwnerOverrides = {
      ...loadOwnerOverrides(),
      waitTimeMins: clamped,
      updatedAt: new Date().toISOString(),
    };
    saveOwnerOverrides(next);
    setOwnerOverrides(next);

    const sessionToken = loadOwnerSessionToken();
    if (sessionToken) {
      void updateRemoteShopStatus(sessionToken, { waitTimeMins: clamped });
    }
  }, []);

  const toggleItemSoldOut = useCallback((itemId: string) => {
    const current = loadOwnerOverrides();
    const nextSoldOut = { ...current.soldOutIds };
    if (nextSoldOut[itemId]) {
      delete nextSoldOut[itemId];
    } else {
      nextSoldOut[itemId] = true;
    }
    const next: OwnerOverrides = {
      ...current,
      soldOutIds: nextSoldOut,
      updatedAt: new Date().toISOString(),
    };
    saveOwnerOverrides(next);
    setOwnerOverrides(next);

    const sessionToken = loadOwnerSessionToken();
    if (sessionToken) {
      void updateRemoteShopStatus(sessionToken, { soldOutIds: nextSoldOut });
    }
  }, []);

  const resetAllOwnerSettings = useCallback(() => {
    const defaults = resetOwnerOverrides();
    setOwnerOverrides(defaults);

    const sessionToken = loadOwnerSessionToken();
    if (sessionToken) {
      void updateRemoteShopStatus(sessionToken, {
        isOpen: defaults.isOpen,
        waitTimeMins: defaults.waitTimeMins,
        reopenMessage: defaults.reopenMessage,
        soldOutIds: defaults.soldOutIds,
      });
    }
  }, []);

  const totals = useMemo(() => getCartTotals(cart), [cart]);

  return {
    hydrated,
    cart,
    totals,
    activeOrder,
    ownerOverrides,
    isItemSoldOut,
    getItemQuantity,
    getItemTotalQuantity,
    addItem,
    decrementItem,
    incrementLineByKey,
    decrementLineByKey,
    removeLineByKey,
    clearCart,
    placeOrder,
    markOrderUpiPaid,
    dismissActiveOrder,
    setStoreOpen,
    setReopenMessage,
    setWaitTime,
    toggleItemSoldOut,
    resetAllOwnerSettings,
  };
}
