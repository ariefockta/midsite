import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export interface AdminOrder {
  id: string;
  tenant_id: string;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  shipping_province: string;
  shipping_city: string;
  shipping_district: string;
  shipping_village: string;
  shipping_postal_code: string;
  shipping_courier: string;
  shipping_service: string;
  status: string;
  payment_provider_token?: string | null;
  payment_provider_url?: string | null;
  subtotal_idr: number;
  voucher_discount_idr: number;
  shipping_cost_idr: number;
  total_idr: number;
  created_at: string;
}

export async function adminListOrders(tenantId: string): Promise<AdminOrder[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&select=*&order=created_at.desc&limit=50`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminOrder[];
}

export async function adminRecentOrders(tenantId: string, limit = 5): Promise<AdminOrder[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&select=*&order=created_at.desc&limit=${limit}`,
    { headers: authHeaders(), cache: "no-store" },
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

/** Count total products for a tenant */
export async function adminProductCount(tenantId: string): Promise<number> {
  const res = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id`,
    { headers: { ...authHeaders(), Prefer: "count=exact" }, cache: "no-store" },
  );
  if (!res.ok) return 0;
  // PostgREST returns content-range header: "0-X/total"
  const range = res.headers.get("content-range");
  if (range) {
    const match = range.match(/\/(\d+)/);
    if (match && match[1]) return parseInt(match[1], 10);
  }
  // Fallback: count the returned rows
  const data = await res.json();
  return Array.isArray(data) ? data.length : 0;
}

export interface TopProduct {
  product_id: string;
  title: string;
  order_count: number;
  revenue_idr: number;
}

/** Get top products by order frequency from stored order items. */
export async function adminTopProducts(tenantId: string, limit = 5): Promise<TopProduct[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order_item?tenant_id=eq.${encodeURIComponent(tenantId)}&select=product_title,quantity,unit_price_idr`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!res.ok) {
    return [];
  }

  const items = (await res.json()) as Array<{
    product_title: string;
    quantity: number;
    unit_price_idr: number;
  }>;

  const map = new Map<string, { title: string; order_count: number; revenue_idr: number }>();
  for (const item of items) {
    const title = item.product_title || "Unknown";
    const existing = map.get(title);
    if (existing) {
      existing.order_count += item.quantity;
      existing.revenue_idr += item.quantity * item.unit_price_idr;
    } else {
      map.set(title, {
        title,
        order_count: item.quantity,
        revenue_idr: item.quantity * item.unit_price_idr,
      });
    }
  }

  return Array.from(map.entries())
    .map(([product_id, data]) => ({ product_id, ...data }))
    .sort((a, b) => b.order_count - a.order_count)
    .slice(0, limit);
}
