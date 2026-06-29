// Customer address CRUD — Req 14.5
// GET: list addresses for customer
// POST: add new address
// PATCH: update address (set primary)

import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-session";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await fetch(
    `${POSTGREST_URL}/address?customer_id=eq.${session.id}&tenant_id=eq.${session.tenantId}&select=*&order=is_primary.desc,created_at.desc`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json([], { status: 200 });
  return NextResponse.json(await res.json());
}

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { province, city, district, village, postal_code, recipient, phone, address_line, is_primary } = body;
  if (!recipient || !phone || !address_line || !province || !city || !district || !village || !postal_code) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // If setting as primary, unset all others first
  if (is_primary) {
    await fetch(
      `${POSTGREST_URL}/address?customer_id=eq.${session.id}&tenant_id=eq.${session.tenantId}&is_primary=eq.true`,
      {
        method: "PATCH",
        headers: serviceHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ is_primary: false }),
      },
    );
  }

  const res = await fetch(`${POSTGREST_URL}/address`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify({
      tenant_id: session.tenantId,
      customer_id: session.id,
      province,
      city,
      district,
      village,
      postal_code,
      recipient,
      phone,
      address_line,
      is_primary: is_primary ?? false,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to create address" }, { status: 500 });
  }
  const rows = await res.json();
  return NextResponse.json(rows[0] ?? {}, { status: 201 });
}
