// Customer auth API — register & login via PostgREST customer table
// POST /api/auth/customer { action: "register"|"login", tenant_id, email, password, name? }

import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { setCustomerSession } from "@/lib/customer-session";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (stored.startsWith("scrypt:")) {
    const [, saltValue, hashValue] = stored.split(":");
    if (!saltValue || !hashValue) return false;
    const expected = Buffer.from(hashValue, "base64url");
    const actual = scryptSync(password, Buffer.from(saltValue, "base64url"), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
  const legacy = createHash("sha256").update(password).digest("hex");
  const expected = Buffer.from(stored);
  const actual = Buffer.from(legacy);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { action, tenant_id, email, password, name, phone } = body;

  if (!action || !tenant_id || !email || !password) {
    return NextResponse.json(
      { error: "action, tenant_id, email, password required" },
      { status: 400 },
    );
  }

  if (action === "register") {
    return handleRegister(tenant_id, email, password, name ?? "", phone ?? "");
  } else if (action === "login") {
    return handleLogin(tenant_id, email, password);
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

async function handleRegister(
  tenantId: string,
  email: string,
  password: string,
  name: string,
  phone: string,
) {
  if (password.length < 6) {
    return NextResponse.json({ error: "Password minimal 6 karakter" }, { status: 400 });
  }
  const cleanPhone = String(phone).trim().replace(/[^\d+]/g, "");
  if (!cleanPhone) {
    return NextResponse.json({ error: "Nomor telepon wajib diisi" }, { status: 400 });
  }

  // Insert customer into PostgREST
  const res = await fetch(`${POSTGREST_URL}/customer`, {
    method: "POST",
    headers: {
      ...serviceHeaders(),
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      tenant_id: tenantId,
      email: email.toLowerCase().trim(),
      password_hash: hashPassword(password),
      name: name.trim(),
      phone: cleanPhone,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    // Unique constraint violation = email already registered
    if (errText.includes("duplicate") || errText.includes("unique") || res.status === 409) {
      return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal mendaftar" }, { status: 500 });
  }

  const rows = await res.json();
  const customer = Array.isArray(rows) ? rows[0] : rows;

  // Set session cookie
  await setCustomerSession({
    id: customer.id,
    email: customer.email,
    name: customer.name,
    tenantId,
  });

  return NextResponse.json({
    ok: true,
    customer: { id: customer.id, email: customer.email, name: customer.name },
  });
}

async function handleLogin(tenantId: string, email: string, password: string) {
  // Query customer by email + tenant_id
  const res = await fetch(
    `${POSTGREST_URL}/customer?tenant_id=eq.${encodeURIComponent(tenantId)}&email=eq.${encodeURIComponent(email.toLowerCase().trim())}&select=id,email,name,password_hash&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Gagal login" }, { status: 500 });
  }

  const rows = await res.json();
  if (!rows.length) {
    return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
  }

  const customer = rows[0];

  // Compare password hash
  if (!verifyPassword(password, customer.password_hash)) {
    return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
  }

  if (!customer.password_hash.startsWith("scrypt:")) {
    await fetch(`${POSTGREST_URL}/customer?id=eq.${customer.id}&tenant_id=eq.${encodeURIComponent(tenantId)}`, {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ password_hash: hashPassword(password) }),
    });
  }

  // Set session cookie
  await setCustomerSession({
    id: customer.id,
    email: customer.email,
    name: customer.name,
    tenantId,
  });

  return NextResponse.json({
    ok: true,
    customer: { id: customer.id, email: customer.email, name: customer.name },
  });
}
