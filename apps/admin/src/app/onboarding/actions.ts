"use server";

import { getSessionUser } from "@/lib/session";
import { createBillingCheckout, getBillablePlan, normalizePlanCode } from "@/lib/billing";
import { templatesForPlan } from "@midsite/shared/templates";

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
  paymentUrl?: string;
  error?: string;
}

export async function createTenantAction(formData: FormData): Promise<OnboardingResult> {
  const storeName = String(formData.get("store_name") ?? "").trim();
  const ownerName = String(formData.get("owner_name") ?? "").trim();
  const ownerPhone = String(formData.get("owner_phone") ?? "").trim().replace(/[^\d+]/g, "");
  const subdomain = String(formData.get("subdomain") ?? "").trim().toLowerCase();
  const planCode = normalizePlanCode(String(formData.get("plan_code") ?? "starter"));
  const requestedTemplate = String(formData.get("template_id") ?? "lentera");
  const user = await getSessionUser();
  const userId = String(formData.get("user_id") ?? "").trim() || user?.id || "";

  if (!ownerName || !ownerPhone || !storeName || !subdomain || !userId) {
    return { ok: false, error: "Nama, telepon owner, nama toko, subdomain, dan sesi user wajib tersedia" };
  }
  if (subdomain.length < 3 || subdomain.length > 20 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(subdomain)) {
    return { ok: false, error: "Subdomain harus 3-20 karakter, huruf kecil, angka, atau strip" };
  }

  let target;
  try {
    target = getBillablePlan(planCode);
  } catch {
    return { ok: false, error: "Paket tidak valid" };
  }
  const templateId = templatesForPlan(target.code).some((template) => template.id === requestedTemplate)
    ? requestedTemplate
    : "lentera";

  const checkRes = await fetch(
    `${POSTGREST_URL}/tenant?subdomain=eq.${encodeURIComponent(subdomain)}&select=id&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (checkRes.ok && (await checkRes.json()).length > 0) {
    return { ok: false, error: `Subdomain "${subdomain}" sudah dipakai` };
  }

  const tenantRes = await fetch(`${POSTGREST_URL}/tenant`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({ subdomain, name: storeName }),
  });
  if (!tenantRes.ok) return { ok: false, error: `Gagal membuat tenant: ${await tenantRes.text()}` };
  const tenant = (await tenantRes.json())[0];

  const membershipRes = await fetch(`${POSTGREST_URL}/user_membership`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({
      tenant_id: tenant.id,
      user_id: userId,
      role: "owner",
      status: "active",
      display_name: ownerName,
      email: user?.email ?? "",
      phone: ownerPhone,
    }),
  });
  if (!membershipRes.ok) {
    await fetch(`${POSTGREST_URL}/tenant?id=eq.${tenant.id}`, { method: "DELETE", headers: svcHeaders() });
    return { ok: false, error: `Gagal membuat owner tenant: ${await membershipRes.text()}` };
  }

  const subscriptionRes = await fetch(`${POSTGREST_URL}/subscription`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({
      tenant_id: tenant.id,
      plan_code: target.code,
      status: target.plan.priceIdr > 0 ? "pending_payment" : "active",
    }),
  });
  if (!subscriptionRes.ok) {
    await fetch(`${POSTGREST_URL}/tenant?id=eq.${tenant.id}`, { method: "DELETE", headers: svcHeaders() });
    return { ok: false, error: `Gagal membuat subscription: ${await subscriptionRes.text()}` };
  }
  const subscription = (await subscriptionRes.json())[0];

  await fetch(`${POSTGREST_URL}/theme_settings`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({
      tenant_id: tenant.id,
      template_id: templateId,
      primary_color: "#00535b",
      secondary_color: "#8e4e14",
      published_at: new Date().toISOString(),
    }),
  });

  if (target.plan.priceIdr === 0) {
    return { ok: true, tenantId: tenant.id, subdomain };
  }

  const adminOrigin = process.env.ADMIN_PUBLIC_ORIGIN
    ?? (process.env.ADMIN_DOMAIN ? `https://${process.env.ADMIN_DOMAIN}` : "http://admin.localhost:3001");
  try {
    const checkout = await createBillingCheckout({
      tenantId: tenant.id,
      subscriptionId: subscription?.id ?? null,
      planCode: target.code,
      purpose: "onboarding",
      customerEmail: user?.email ?? "",
      finishUrl: `${adminOrigin}/billing/success`,
    });
    return { ok: true, tenantId: tenant.id, subdomain, paymentUrl: checkout.paymentUrl };
  } catch (error) {
    return {
      ok: false,
      tenantId: tenant.id,
      subdomain,
      error: error instanceof Error ? error.message : "Gagal memulai pembayaran",
    };
  }
}
