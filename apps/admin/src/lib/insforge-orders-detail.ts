import "server-only";
import type { AdminOrder } from "./insforge-orders";
import { getCurrentTenantContext } from "./rbac";
import { serviceHeaders } from "./postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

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
  const res = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(id)}&tenant_id=eq.${encodeURIComponent(context.tenant.id)}&select=*&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as AdminOrder[];
  return rows[0] ?? null;
}

export async function fetchAdminOrderItems(orderId: string): Promise<AdminOrderItem[]> {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return [];
  const res = await fetch(
    `${POSTGREST_URL}/order_item?order_id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(context.tenant.id)}&select=*`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminOrderItem[];
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: string,
): Promise<void> {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return;
  const shouldRestoreInventory = nextStatus === "cancelled" || nextStatus === "refunded";
  if (shouldRestoreInventory) {
    await restoreInventoryOnce(orderId, context.tenant.id);
  }

  await fetch(`${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(context.tenant.id)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status: nextStatus }),
  });
}

async function restoreInventoryOnce(orderId: string, tenantId: string): Promise<void> {
  const orderResponse = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,metadata&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const order = orderResponse.ok ? (await orderResponse.json())[0] as { metadata?: Record<string, unknown> } | undefined : undefined;
  const metadata = order?.metadata ?? {};
  if (metadata.inventory_restored_at) return;

  const itemsResponse = await fetch(
    `${POSTGREST_URL}/order_item?order_id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(tenantId)}&select=variant_id,quantity`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const items = itemsResponse.ok ? await itemsResponse.json() as Array<{ variant_id: string | null; quantity: number }> : [];
  for (const item of items) {
    if (!item.variant_id || item.quantity <= 0) continue;
    await fetch(`${POSTGREST_URL}/rpc/restore_inventory`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ p_variant_id: item.variant_id, p_quantity: item.quantity }),
    });
  }

  await fetch(`${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(tenantId)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      metadata: {
        ...metadata,
        inventory_restored_at: new Date().toISOString(),
      },
    }),
  });
}

/**
 * Sync payment status from Midtrans for orders still in pending_payment.
 * This is the admin-side equivalent of storefront's syncPaymentStatus.
 * Checks Midtrans API and updates DB if payment has settled.
 */
export async function syncOrderPaymentStatus(orderId: string): Promise<string | null> {
  const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
  const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";

  if (!MIDTRANS_SERVER_KEY) return null;

  // Check current status — skip if not pending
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
