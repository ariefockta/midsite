// Customer storefront auth — POST /api/auth/customer/login
// Req 14: Customer register/login per tenant, session scoped per tenant

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { email, password, tenant_id, mode } = body;
  if (!email || !password || !tenant_id) {
    return NextResponse.json({ error: "email, password, tenant_id required" }, { status: 400 });
  }

  const endpoint = mode === "signup" ? "/api/auth/users" : "/api/auth/sessions";

  const res = await fetch(`${INSFORGE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json({ error: data?.message ?? "Auth failed" }, { status: res.status });
  }

  // Set session cookie scoped to this tenant
  const store = await cookies();
  const sessionData = JSON.stringify({
    userId: data.user?.id,
    email: data.user?.email,
    tenantId: tenant_id,
    accessToken: data.accessToken,
  });

  store.set(`midsite_customer_${tenant_id.replace(/-/g, "")}`, sessionData, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  return NextResponse.json({
    user: { id: data.user?.id, email: data.user?.email },
    tenantId: tenant_id,
  });
}
