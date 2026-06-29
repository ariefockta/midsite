import { NextRequest, NextResponse } from "next/server";
import { TENANT_HEADER } from "@/lib/tenant";
import { grantOrderAccess } from "@/lib/order-access";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

function identityPart(email: string, phone: string) {
  const filters = [
    email ? `customer_email.eq.${encodeURIComponent(email)}` : "",
    phone ? `customer_phone.eq.${encodeURIComponent(phone)}` : "",
  ].filter(Boolean);

  if (filters.length > 1) return `&or=(${filters.join(",")})`;
  if (email) return `&customer_email=eq.${encodeURIComponent(email)}`;
  return `&customer_phone=eq.${encodeURIComponent(phone)}`;
}

export async function GET(req: NextRequest) {
  const tenantId = req.headers.get(TENANT_HEADER) ?? "";
  const email = (req.nextUrl.searchParams.get("email") ?? "").trim().toLowerCase();
  const phone = normalizePhone((req.nextUrl.searchParams.get("phone") ?? "").trim());
  const orderId = (req.nextUrl.searchParams.get("order_id") ?? "").trim();

  if (!tenantId || !orderId || (!email && !phone)) {
    return NextResponse.json({ error: "Nomor pesanan dan email atau nomor HP wajib diisi" }, { status: 400 });
  }

  const select = "id,status,total_idr,created_at,customer_email,customer_phone";
  const base = `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}${identityPart(email, phone)}`;

  const res = await fetch(
    `${base}&id=eq.${encodeURIComponent(orderId)}&select=${select}&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json({ order: null, orders: [] });
  const orders = await res.json();
  if (orders.length === 0) return NextResponse.json({ order: null, orders: [] }, { status: 404 });
  await grantOrderAccess(orders[0].id);
  return NextResponse.json({ order: orders[0], orders });
}
