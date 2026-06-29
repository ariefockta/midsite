// Proxy API for product-related operations (variant + product_image)
// Avoids CORS issues from client-side fetch to PostgREST directly

import { NextRequest, NextResponse } from "next/server";
import { getCurrentTenantContext } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function POST(req: NextRequest) {
  const context = await getCurrentTenantContext();
  if (!context.tenant || !context.role) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const { action, ...data } = body;

  if (action === "add_variant") {
    if (data.tenant_id !== context.tenant.id) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
    }
    const ownedProduct = await fetch(
      `${POSTGREST_URL}/product?id=eq.${encodeURIComponent(String(data.product_id ?? ""))}&tenant_id=eq.${encodeURIComponent(context.tenant.id)}&select=id&limit=1`,
      { headers: svcHeaders(), cache: "no-store" },
    );
    if (!ownedProduct.ok || (await ownedProduct.json()).length === 0) {
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }
    const res = await fetch(`${POSTGREST_URL}/variant`, {
      method: "POST",
      headers: { ...svcHeaders(), Prefer: "return=representation" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ ok: false, error: err }, { status: res.status });
    }
    return NextResponse.json({ ok: true, data: await res.json() });
  }

  if (action === "add_image") {
    if (data.tenant_id !== context.tenant.id) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
    }
    const ownedProduct = await fetch(
      `${POSTGREST_URL}/product?id=eq.${encodeURIComponent(String(data.product_id ?? ""))}&tenant_id=eq.${encodeURIComponent(context.tenant.id)}&select=id&limit=1`,
      { headers: svcHeaders(), cache: "no-store" },
    );
    if (!ownedProduct.ok || (await ownedProduct.json()).length === 0) {
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }
    const res = await fetch(`${POSTGREST_URL}/product_image`, {
      method: "POST",
      headers: { ...svcHeaders(), Prefer: "return=representation" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ ok: false, error: err }, { status: res.status });
    }
    return NextResponse.json({ ok: true, data: await res.json() });
  }

  if (action === "patch_product") {
    const { product_id, ...patchData } = data;
    if (patchData.tenant_id && patchData.tenant_id !== context.tenant.id) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 403 });
    }
    delete patchData.tenant_id;
    const res = await fetch(
      `${POSTGREST_URL}/product?id=eq.${encodeURIComponent(String(product_id ?? ""))}&tenant_id=eq.${encodeURIComponent(context.tenant.id)}`,
      {
      method: "PATCH",
      headers: { ...svcHeaders(), Prefer: "return=representation" },
      body: JSON.stringify(patchData),
      },
    );
    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ ok: false, error: err }, { status: res.status });
    }
    const rows = await res.json().catch(() => []);
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, data: rows[0] });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}
