// Admin orders via Supabase client (replaces insforge-orders.ts).
import "server-only";
import { createClient } from "@supabase/supabase-js";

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

export async function adminListOrders(
  tenantId: string,
): Promise<AdminOrder[]> {
  const { data, error } = await supabase
    .from("order")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return [];
  return (data ?? []) as AdminOrder[];
}

export async function adminRecentOrders(
  tenantId: string,
  limit = 5,
  options: { since?: Date; strict?: boolean } = {},
): Promise<AdminOrder[]> {
  let query = supabase
    .from("order")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (options.since) {
    query = query.gte("created_at", options.since.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    if (options.strict) throw new Error(`Dashboard recent orders request failed (${error.message})`);
    return [];
  }
  return (data ?? []) as AdminOrder[];
}

export type DashboardRangeDays = 7 | 14 | 30 | 90;

export function parseDashboardRange(
  value?: string | string[],
  advanced = false,
): DashboardRangeDays {
  if (!advanced) return 7;
  const days = typeof value === "string" ? Number(value) : Number.NaN;
  return [7, 14, 30, 90].includes(days) ? (days as DashboardRangeDays) : 7;
}

export function dashboardRangeStart(
  days: DashboardRangeDays,
  now = new Date(),
): string {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}

export async function adminFulfillmentStats(
  tenantId: string,
  options: { since?: Date; strict?: boolean } = {},
): Promise<{ total: number; pending: number; paid: number; grossIdr: number }> {
  const totals = { total: 0, pending: 0, paid: 0, grossIdr: 0 };
  const pageSize = 1000;
  let offset = 0;
  let expectedTotal: number | null = null;

  try {
    while (true) {
      let query = supabase
        .from("order")
        .select("id,status,total_idr", { count: "exact" })
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (options.since) {
        query = query.gte("created_at", options.since.toISOString());
      }

      const { data, error, count } = await query;

      if (error) throw new Error(`Dashboard order data request failed (${error.message})`);

      if (offset === 0 && count !== null) {
        expectedTotal = count;
      }

      const orders = data as Array<{ status: string; total_idr: number }> ?? [];

      for (const order of orders) {
        totals.total += 1;
        if (order.status === "pending_payment") totals.pending += 1;
        if (
          ["paid", "packed", "shipped", "delivered"].includes(order.status)
        ) {
          const totalIdr = Number(order.total_idr);
          if (!Number.isFinite(totalIdr)) {
            throw new Error("Dashboard order data contains an invalid total");
          }
          totals.paid += 1;
          totals.grossIdr += totalIdr;
        }
      }

      if (expectedTotal === null) throw new Error("Dashboard order data response has no exact total");
      offset += orders.length;
      if (offset >= expectedTotal!) break;
    }
  } catch (error) {
    if (options.strict) throw error;
    return { total: 0, pending: 0, paid: 0, grossIdr: 0 };
  }

  return totals;
}

export async function adminProductCount(
  tenantId: string,
  options: { strict?: boolean } = {},
): Promise<number> {
  const { count, error } = await supabase
    .from("product")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", tenantId);

  if (error) {
    if (options.strict) throw new Error(`Dashboard product count request failed (${error.message})`);
    return 0;
  }
  return count ?? 0;
}

export interface TopProduct {
  product_id: string;
  title: string;
  order_count: number;
  revenue_idr: number;
}

export async function adminTopProducts(
  tenantId: string,
  limit = 5,
  options: { strict?: boolean } = {},
): Promise<TopProduct[]> {
  const { data, error } = await supabase
    .from("order_item")
    .select("product_title,quantity,unit_price_idr")
    .eq("tenant_id", tenantId);

  if (error) {
    if (options.strict) throw new Error(`Dashboard top products request failed (${error.message})`);
    return [];
  }

  const items = (data ?? []) as Array<{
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
