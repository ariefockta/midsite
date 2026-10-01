import "server-only";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export interface OrderRecord {
  id: string;
  tenant_id: string;
  customer_email: string;
  customer_name: string;
  status: string;
  subtotal_idr: number;
  voucher_discount_idr: number;
  shipping_cost_idr: number;
  total_idr: number;
  payment_provider_token?: string | null;
  payment_provider_url?: string | null;
  created_at: string;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  sku: string;
  product_title: string;
  variant_title: string;
  quantity: number;
  unit_price_idr: number;
}

export async function fetchOrderById(
  id: string,
  tenantId: string,
): Promise<OrderRecord | null> {
  const res = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(id)}&tenant_id=eq.${encodeURIComponent(tenantId)}&select=*&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as OrderRecord[];
  return rows[0] ?? null;
}

export async function fetchOrderItems(orderId: string): Promise<OrderItemRecord[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order_item?order_id=eq.${encodeURIComponent(orderId)}&select=*`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as OrderItemRecord[];
}

export async function markOrderPaid(orderId: string): Promise<void> {
  await fetch(`${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status: "paid" }),
  });
}
