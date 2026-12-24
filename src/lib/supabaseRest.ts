import type { OrderKitchenStatus, OrderRecord, OwnerOverrides } from "@/types/momo";

/**
 * Ultra-lightweight, zero-dependency Supabase REST & RPC client (~1.5 KB).
 * Keeps `/` First Load JS tiny so scanning the QR still paints in under 1 second.
 * Uses ONLY the public publishable key (never a service_role/secret key).
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://ombltbiarklojqxaoyjb.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_wAnyok0-Vomddrq_MJLkoA_DfFJg_aO";

function getHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

interface DbShopStatusRow {
  id: string;
  is_open: boolean;
  wait_time_mins: number;
  reopen_message: string;
  sold_out_ids: Record<string, boolean> | null;
  updated_at: string;
}

export interface DbOrderRow {
  id: string;
  token: string;
  items: OrderRecord["items"];
  total_items: number;
  total_amount: number;
  spice_level: OrderRecord["spiceLevel"];
  customer_name: string | null;
  customer_phone: string | null;
  payment_method: OrderRecord["paymentMethod"];
  payment_status: OrderRecord["paymentStatus"];
  kitchen_status: OrderKitchenStatus;
  wait_time_mins: number;
  delhi_landmark: string;
  created_at: string;
}

function mapStatusRow(row: DbShopStatusRow): OwnerOverrides {
  return {
    isOpen: Boolean(row.is_open),
    waitTimeMins: Math.min(20, Math.max(3, Number(row.wait_time_mins) || 6)),
    reopenMessage: row.reopen_message || undefined,
    soldOutIds:
      row.sold_out_ids && typeof row.sold_out_ids === "object"
        ? row.sold_out_ids
        : {},
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function mapOrderRow(row: DbOrderRow): OrderRecord {
  return {
    dbId: row.id,
    token: row.token,
    items: Array.isArray(row.items) ? row.items : [],
    totalItems: row.total_items,
    totalAmount: row.total_amount,
    spiceLevel: row.spice_level,
    customerName: row.customer_name ?? undefined,
    customerPhone: row.customer_phone ?? undefined,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    kitchenStatus: row.kitchen_status ?? "new",
    waitTimeMins: row.wait_time_mins,
    delhiLandmark: row.delhi_landmark,
    createdAt: row.created_at,
  };
}

export async function fetchRemoteShopStatus(): Promise<OwnerOverrides | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/shop_status?id=eq.main&select=id,is_open,wait_time_mins,reopen_message,sold_out_ids,updated_at`,
      {
        method: "GET",
        headers: getHeaders(),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as DbShopStatusRow[];
    return rows[0] ? mapStatusRow(rows[0]) : null;
  } catch {
    return null;
  }
}

export async function verifyOwnerPinRemote(pin: string): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/owner_verify_pin`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ p_pin: pin }),
    });
    if (!res.ok) return false;
    return (await res.json()) === true;
  } catch {
    return false;
  }
}

export async function updateRemoteShopStatus(
  pin: string,
  patch: {
    isOpen?: boolean;
    waitTimeMins?: number;
    reopenMessage?: string;
    soldOutIds?: Record<string, boolean>;
  }
): Promise<OwnerOverrides | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/owner_update_shop_status`,
      {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          p_pin: pin,
          p_is_open: patch.isOpen ?? null,
          p_wait_time_mins: patch.waitTimeMins ?? null,
          p_reopen_message: patch.reopenMessage ?? null,
          p_sold_out_ids: patch.soldOutIds ?? null,
        }),
      }
    );
    if (!res.ok) return null;
    const row = (await res.json()) as DbShopStatusRow;
    return row ? mapStatusRow(row) : null;
  } catch {
    return null;
  }
}

export async function submitRemoteOrder(order: OrderRecord): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
      method: "POST",
      headers: getHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify({
        token: order.token,
        items: order.items,
        total_items: order.totalItems,
        total_amount: order.totalAmount,
        spice_level: order.spiceLevel,
        customer_name: order.customerName ?? null,
        customer_phone: order.customerPhone ?? null,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        kitchen_status: "new",
        wait_time_mins: order.waitTimeMins,
        delhi_landmark: order.delhiLandmark,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchRemoteOrders(pin: string): Promise<OrderRecord[] | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_list_orders`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ p_pin: pin }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as DbOrderRow[];
    return Array.isArray(rows) ? rows.map(mapOrderRow) : [];
  } catch {
    return null;
  }
}

export async function updateRemoteOrder(
  pin: string,
  orderId: string,
  patch: {
    kitchenStatus?: OrderKitchenStatus;
    paymentStatus?: OrderRecord["paymentStatus"];
  }
): Promise<OrderRecord | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_update_order`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        p_pin: pin,
        p_order_id: orderId,
        p_kitchen_status: patch.kitchenStatus ?? null,
        p_payment_status: patch.paymentStatus ?? null,
      }),
    });
    if (!res.ok) return null;
    const row = (await res.json()) as DbOrderRow;
    return row ? mapOrderRow(row) : null;
  } catch {
    return null;
  }
}

export async function deleteRemoteOrder(
  pin: string,
  orderId: string
): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_delete_order`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ p_pin: pin, p_order_id: orderId }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearRemoteCompletedOrders(pin: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/admin_clear_completed`,
      {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ p_pin: pin }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
