"use server";

import { redirect } from "next/navigation";
import { setSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    Prefer: "return=representation",
  };
}

export interface OnboardingResult {
  ok: boolean;
  tenantId?: string;
  subdomain?: string;
  error?: string;
}

export async function createTenantAction(formData: FormData): Promise<OnboardingResult> {
  const storeName = String(formData.get("store_name") ?? "").trim();
  const subdomain = String(formData.get("subdomain") ?? "").trim().toLowerCase();
  const planCode = String(formData.get("plan_code") ?? "free");
  const userId = String(formData.get("user_id") ?? "");

  if (!storeName || !subdomain) {
    return { ok: false, error: "Nama toko dan subdomain wajib diisi" };
  }

  // Validate subdomain format: lowercase, alphanumeric + hyphens, 3-20 chars
  if (subdomain.length < 3 || subdomain.length > 20) {
    return { ok: false, error: "Subdomain harus 3-20 karakter" };
  }
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(subdomain) && !/^[a-z0-9]{3,20}$/.test(subdomain)) {
    return { ok: false, error: "Format subdomain tidak valid (huruf kecil, angka, dan strip saja)" };
  }

  // Validate plan code
  const validPlans = ["free", "starter", "basic", "pro", "business"];
  const normalizedPlan = planCode === "starter" ? "free" : planCode;
  if (!validPlans.includes(normalizedPlan)) {
    return { ok: false, error: "Paket tidak valid" };
  }

  // Check subdomain availability
  const checkRes = await fetch(
    `${POSTGREST_URL}/tenant?subdomain=eq.${encodeURIComponent(subdomain)}&select=id&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (checkRes.ok) {
    const existing = await checkRes.json();
    if (existing.length > 0) {
      return { ok: false, error: `Subdomain "${subdomain}" sudah dipakai` };
    }
  }

  // 1. Create tenant
  const tenantRes = await fetch(`${POSTGREST_URL}/tenant`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({ subdomain, name: storeName }),
  });
  if (!tenantRes.ok) {
    const text = await tenantRes.text();
    return { ok: false, error: `Gagal membuat tenant: ${text}` };
  }
  const [tenant] = await tenantRes.json();

  // 2. Create subscription with selected plan
  await fetch(`${POSTGREST_URL}/subscription`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({
      tenant_id: tenant.id,
      plan_code: normalizedPlan,
      status: "active",
    }),
  });

  // Create user_membership if userId provided
  if (userId) {
    await fetch(`${POSTGREST_URL}/user_membership`, {
      method: "POST",
      headers: svcHeaders(),
      body: JSON.stringify({
        tenant_id: tenant.id,
        user_id: userId,
        role: "owner",
        status: "active",
      }),
    });
  }

  return { ok: true, tenantId: tenant.id, subdomain };
}
