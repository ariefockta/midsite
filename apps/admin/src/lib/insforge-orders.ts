import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export interface AdminOrder {
  id: string;
  tenant_id: string;
  customer_email: string;
  customer_name: string;
  status: string;
  subtotal_idr: number;
  voucher_discount_idr: number;
  shipping_cost_idr: number;
  total_idr: number;
  created_at: string;
}

export async function adminListOrders(tenantId: string): Promise<AdminOrder[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&select=*&order=created_at.desc&limit=50`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminOrder[];
}

export async function adminFulfillmentStats(tenantId: string): Promise<{
  total: number;
  pending: number;
  paid: number;
  grossIdr: number;
}> {
  const orders = await adminListOrders(tenantId);
  let pending = 0;
  let paid = 0;
  let grossIdr = 0;
  for (const o of orders) {
    if (o.status === "pending_payment") pending += 1;
    if (["paid", "packed", "shipped", "delivered"].includes(o.status)) {
      paid += 1;
      grossIdr += o.total_idr;
    }
  }
  return { total: orders.length, pending, paid, grossIdr };
}
