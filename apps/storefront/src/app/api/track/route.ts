// Order tracking API — GET /api/track?tenant_id=x&email=x&order_id=x (optional)
// Jika order_id tidak diisi, return semua order untuk email tersebut

import { NextRequest, NextResponse } from "next/server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest) {
  const tenantId = req.nextUrl.searchParams.get("tenant_id");
  const email = req.nextUrl.searchParams.get("email");
  const orderId = req.nextUrl.searchParams.get("order_id");

  if (!tenantId || !email) {
    return NextResponse.json({ error: "Email dan tenant wajib diisi" }, { status: 400 });
  }

  // If order_id provided, fetch specific order
  if (orderId && orderId.trim()) {
    const res = await fetch(
      `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(tenantId)}&customer_email=eq.${encodeURIComponent(email)}&select=id,status,total_idr,created_at,customer_email&limit=1`,
      { cache: "no-store" },
    );
    if (!res.ok) return NextResponse.json({ order: null, orders: [] });
    const rows = await res.json();
    const order = rows[0] ?? null;
    if (!order) return NextResponse.json({ order: null, orders: [] }, { status: 404 });
    return NextResponse.json({ order, orders: [order] });
  }

  // No order_id — fetch all orders for this email
  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&customer_email=eq.${encodeURIComponent(email)}&select=id,status,total_idr,created_at,customer_email&order=created_at.desc&limit=20`,
    { cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json({ order: null, orders: [] });
  const orders = await res.json();
  if (orders.length === 0) return NextResponse.json({ order: null, orders: [] }, { status: 404 });
  return NextResponse.json({ order: orders[0], orders });
}
