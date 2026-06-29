// Order CSV export (Req 13.6) — GET /api/orders/export?tenant_id=xxx
import { NextRequest, NextResponse } from "next/server";
import { getCurrentTenantContext } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export async function GET(req: NextRequest) {
  const context = await getCurrentTenantContext();
  const tenantId = req.nextUrl.searchParams.get("tenant_id");
  if (!tenantId) return NextResponse.json({ error: "tenant_id required" }, { status: 400 });
  if (!context.tenant || tenantId !== context.tenant.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,customer_email,customer_name,status,subtotal_idr,voucher_discount_idr,shipping_cost_idr,total_idr,created_at&order=created_at.desc`,
    {
      headers: {
        "Content-Type": "application/json",
        ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
      },
      cache: "no-store",
    },
  );
  if (!res.ok) return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });

  const orders = await res.json();

  // Build CSV
  const headers = ["Order ID", "Customer Email", "Customer Name", "Status", "Subtotal", "Voucher Discount", "Shipping", "Total", "Created At"];
  const rows = orders.map((o: Record<string, unknown>) =>
    [o.id, o.customer_email, o.customer_name, o.status, o.subtotal_idr, o.voucher_discount_idr, o.shipping_cost_idr, o.total_idr, o.created_at]
      .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${tenantId.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
