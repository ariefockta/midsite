// Admin order details via Supabase client (replaces insforge-orders-detail.ts).
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getCurrentTenantContext } from "./rbac";
import type { AdminOrder } from "./orders";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diatur",
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export interface AdminOrderItem {
  id: string;
  tenant_id: string;
  order_id: string;
  variant_id: string | null;
  sku: string;
  product_title: string;
  variant_title: string;
  quantity: number;
  unit_price_idr: number;
}

export async function fetchAdminOrderById(id: string): Promise<AdminOrder | null> {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return null;
  const { data, error } = await supabase
    .from("order")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", context.tenant.id)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return data as AdminOrder;
}

export async function fetchAdminOrderItems(orderId: string): Promise<AdminOrderItem[]> {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return [];
  const { data, error } = await supabase
    .from("order_item")
    .select("*")
    .eq("order_id", orderId)
    .eq("tenant_id", context.tenant.id);

  if (error) return [];
  return (data ?? []) as AdminOrderItem[];
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: string,
): Promise<void> {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return;
  const shouldRestoreInventory =
    nextStatus === "cancelled" || nextStatus === "refunded";
  if (shouldRestoreInventory) {
    await restoreInventoryOnce(orderId, context.tenant.id);
  }

  const { error } = await supabase
    .from("order")
    .update({ status: nextStatus })
    .eq("id", orderId)
    .eq("tenant_id", context.tenant.id);

  if (error) throw error;
}

async function restoreInventoryOnce(
  orderId: string,
  tenantId: string,
): Promise<void> {
  const { data: order } = await supabase
    .from("order")
    .select("id,metadata")
    .eq("id", orderId)
    .eq("tenant_id", tenantId)
    .limit(1)
    .maybeSingle();

  const metadata = order?.metadata ?? {};
  if (metadata.inventory_restored_at) return;

  const { data: items, error: itemsError } = await supabase
    .from("order_item")
    .select("variant_id,quantity")
    .eq("order_id", orderId)
    .eq("tenant_id", tenantId);

  if (itemsError) return;

  for (const item of items) {
    if (!item.variant_id || item.quantity <= 0) continue;
    await supabase.rpc("restore_inventory", {
      p_variant_id: item.variant_id,
      p_quantity: item.quantity,
    });
  }

  await supabase
    .from("order")
    .update({
      metadata: {
        ...metadata,
        inventory_restored_at: new Date().toISOString(),
      },
    })
    .eq("id", orderId)
    .eq("tenant_id", tenantId);
}

export async function syncOrderPaymentStatus(
  orderId: string,
): Promise<string | null> {
  const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
  const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";

  if (!MIDTRANS_SERVER_KEY) return null;

  const order = await fetchAdminOrderById(orderId);
  if (!order || order.status !== "pending_payment") return order?.status ?? null;
  if (String(order.payment_provider_token ?? "").startsWith("MANUAL-")) return "pending_payment";

  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";

  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");

  try {
    const res = await fetch(`${baseUrl}/${encodeURIComponent(orderId)}/status`, {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[admin-sync] Midtrans status check failed: ${res.status}`);
      return null;
    }

    const data = await res.json() as {
      transaction_status: string;
      fraud_status?: string;
      order_id: string;
    };

    const txStatus = data.transaction_status;
    const fraudStatus = data.fraud_status ?? "accept";

    let newStatus: string | null = null;

    if ((txStatus === "capture" || txStatus === "settlement") && fraudStatus === "accept") {
      newStatus = "paid";
    } else if (txStatus === "expire" || txStatus === "cancel" || txStatus === "deny") {
      newStatus = "cancelled";
    }

    if (newStatus) {
      await transitionOrderStatus(orderId, newStatus);
      return newStatus;
    }

    return "pending_payment";
  } catch (e) {
    console.error("[admin-sync] Midtrans check failed:", e);
    return null;
  }
}
