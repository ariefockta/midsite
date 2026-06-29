import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function headers(prefer?: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const response = await fetch(
    `${POSTGREST_URL}/customer_wishlist?tenant_id=eq.${session.tenantId}&customer_id=eq.${session.id}&select=product_slug,product_title,image_url,price_idr&order=created_at.desc`,
    { headers: headers(), cache: "no-store" },
  );
  return NextResponse.json(response.ok ? await response.json() : []);
}

export async function POST(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const items = Array.isArray(body?.items) ? body.items : [body];
  const payload = items
    .map((item: Record<string, unknown>) => ({
      tenant_id: session.tenantId,
      customer_id: session.id,
      product_slug: String(item?.slug ?? "").trim(),
      product_title: String(item?.title ?? "").trim(),
      image_url: item?.imageUrl ? String(item.imageUrl) : null,
      price_idr: Math.max(0, Number(item?.priceIdr ?? 0)),
    }))
    .filter((item: { product_slug: string }) => item.product_slug);
  if (!payload.length) return NextResponse.json({ error: "Produk tidak valid" }, { status: 400 });
  const response = await fetch(`${POSTGREST_URL}/customer_wishlist?on_conflict=tenant_id,customer_id,product_slug`, {
    method: "POST",
    headers: headers("resolution=merge-duplicates,return=minimal"),
    body: JSON.stringify(payload),
  });
  return response.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Gagal menyimpan wishlist" }, { status: 500 });
}

export async function DELETE(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  if (!slug) return NextResponse.json({ error: "Slug wajib diisi" }, { status: 400 });
  const response = await fetch(
    `${POSTGREST_URL}/customer_wishlist?tenant_id=eq.${session.tenantId}&customer_id=eq.${session.id}&product_slug=eq.${encodeURIComponent(slug)}`,
    { method: "DELETE", headers: headers() },
  );
  return response.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Gagal menghapus wishlist" }, { status: 500 });
}
