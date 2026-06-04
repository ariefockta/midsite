import "server-only";
import type { AdminOrder } from "./insforge-orders";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export interface AdminOrderItem {
  id: string;
  order_id: string;
  sku: string;
  product_title: string;
  variant_title: string;
  quantity: number;
  unit_price_idr: number;
}

export async function fetchAdminOrderById(id: string): Promise<AdminOrder | null> {
  const res = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
    { cache: "no-store" },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as AdminOrder[];
  return rows[0] ?? null;
}

export async function fetchAdminOrderItems(orderId: string): Promise<AdminOrderItem[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order_item?order_id=eq.${encodeURIComponent(orderId)}&select=*`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminOrderItem[];
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: string,
): Promise<void> {
  await fetch(`${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus }),
  });
}
