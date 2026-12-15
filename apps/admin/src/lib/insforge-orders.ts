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

export async function adminRecentOrders(
  tenantId: string,
  limit = 5,
  options: { since?: Date; strict?: boolean } = {},
): Promise<AdminOrder[]> {
  const params = new URLSearchParams({
    tenant_id: `eq.${tenantId}`,
    select: "*",
    order: "created_at.desc",
    limit: String(limit),
  });
  if (options.since) params.set("created_at", `gte.${options.since.toISOString()}`);
  const res = await fetch(
    `${POSTGREST_URL}/order?${params}`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) {
    if (options.strict) throw new Error(`Dashboard recent orders request failed (${res.status})`);
    return [];
  }
  return (await res.json()) as AdminOrder[];
}

export type DashboardRangeDays = 7 | 14 | 30 | 90;

export function parseDashboardRange(value?: string | string[], advanced = false): DashboardRangeDays {
  if (!advanced) return 7;
  const days = typeof value === "string" ? Number(value) : Number.NaN;
  return [7, 14, 30, 90].includes(days) ? days as DashboardRangeDays : 7;
}

export function dashboardRangeStart(days: DashboardRangeDays, now = new Date()): string {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

export async function adminFulfillmentStats(
  tenantId: string,
  options: { since?: Date; strict?: boolean } = {},
): Promise<{ total: number; pending: number; paid: number; grossIdr: number }> {
  const totals = { total: 0, pending: 0, paid: 0, grossIdr: 0 };
  // shortcut: page each matching order; use a database aggregate if dashboard traffic makes this latency material.
  const pageSize = 1000;
  let offset = 0;
  let expectedTotal: number | null = null;

  try {
    while (true) {
      const params = new URLSearchParams({
        tenant_id: `eq.${tenantId}`,
        select: "id,status,total_idr",
        order: "created_at.asc,id.asc",
      });
      if (options.since) params.set("created_at", `gte.${options.since.toISOString()}`);
      const headers = {
        ...authHeaders(),
        "Range-Unit": "items",
        Range: `${offset}-${offset + pageSize - 1}`,
        ...(offset === 0 ? { Prefer: "count=exact" } : {}),
      };
      const res = await fetch(`${POSTGREST_URL}/order?${params}`, {
        headers,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Dashboard order data request failed (${res.status})`);
      }
      if (offset === 0) {
        const totalMatch = res.headers.get("content-range")?.match(/\/(\d+)\s*$/);
        const total = totalMatch?.[1] === undefined ? Number.NaN : Number(totalMatch[1]);
        if (!Number.isSafeInteger(total) || total < 0) {
          throw new Error("Dashboard order data response has no exact total");
        }
        expectedTotal = total;
      }
      const orders = await res.json() as Array<{ status: string; total_idr: number }>;
      if (!Array.isArray(orders)) throw new Error("Dashboard order data response is invalid");

      for (const order of orders) {
        totals.total += 1;
        if (order.status === "pending_payment") totals.pending += 1;
        if (["paid", "packed", "shipped", "delivered"].includes(order.status)) {
          const totalIdr = Number(order.total_idr);
          if (!Number.isFinite(totalIdr)) throw new Error("Dashboard order data contains an invalid total");
          totals.paid += 1;
          totals.grossIdr += totalIdr;
        }
      }
      if (expectedTotal === null) throw new Error("Dashboard order data response has no exact total");
      if (orders.length === 0 && offset < expectedTotal) {
        throw new Error("Dashboard order pagination ended before all rows were read");
      }
      offset += orders.length;
      if (offset >= expectedTotal) break;
    }
  } catch (error) {
    if (options.strict) throw error;
    return { total: 0, pending: 0, paid: 0, grossIdr: 0 };
  }

  return totals;
}

/** Count total products for a tenant */
export async function adminProductCount(tenantId: string, options: { strict?: boolean } = {}): Promise<number> {
  const res = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id`,
    { headers: { ...authHeaders(), Prefer: "count=exact" }, cache: "no-store" },
  );
  if (!res.ok) {
    if (options.strict) throw new Error(`Dashboard product count request failed (${res.status})`);
    return 0;
  }
  // PostgREST returns content-range header: "0-X/total"
  const range = res.headers.get("content-range");
  if (range) {
    const match = range.match(/\/(\d+)/);
    if (match && match[1]) return parseInt(match[1], 10);
  }
  if (options.strict) throw new Error("Dashboard product count response has no exact total");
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
export async function adminTopProducts(
  tenantId: string,
  limit = 5,
  options: { strict?: boolean } = {},
): Promise<TopProduct[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order_item?tenant_id=eq.${encodeURIComponent(tenantId)}&select=product_title,quantity,unit_price_idr`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!res.ok) {
    if (options.strict) throw new Error(`Dashboard top products request failed (${res.status})`);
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
