// Customer address CRUD — Req 14.5
// GET: list addresses for customer
// POST: add new address
// PATCH: update address (set primary)

import { NextRequest, NextResponse } from "next/server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest) {
  const customerId = req.nextUrl.searchParams.get("customer_id");
  const tenantId = req.nextUrl.searchParams.get("tenant_id");
  if (!customerId || !tenantId) {
    return NextResponse.json({ error: "customer_id and tenant_id required" }, { status: 400 });
  }

  const res = await fetch(
    `${POSTGREST_URL}/address?customer_id=eq.${customerId}&tenant_id=eq.${tenantId}&select=*&order=is_primary.desc,created_at.desc`,
    { cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json([], { status: 200 });
  return NextResponse.json(await res.json());
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { tenant_id, customer_id, province, city, district, postal_code, recipient, phone, is_primary } = body;
  if (!tenant_id || !customer_id || !recipient) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // If setting as primary, unset all others first
  if (is_primary) {
    await fetch(
      `${POSTGREST_URL}/address?customer_id=eq.${customer_id}&is_primary=eq.true`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_primary: false }),
      },
    );
  }

  const res = await fetch(`${POSTGREST_URL}/address`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id, customer_id, province, city, district, postal_code, recipient, phone,
      is_primary: is_primary ?? false,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to create address" }, { status: 500 });
  }
  const rows = await res.json();
  return NextResponse.json(rows[0] ?? {}, { status: 201 });
}
