"use server";

import { getSessionUser } from "@/lib/session";
import { createBillingCheckout, getBillablePlan, normalizePlanCode } from "@/lib/billing";
import { templatesForPlan } from "@midsite/shared/templates";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

// Business-type stored on the tenant row (distinct from tenant_mode/template).
// Must match the DB CHECK constraint: store_type IN ('ecommerce','affiliate','dropship').
const STORE_TYPES = ["ecommerce", "affiliate", "dropship"] as const;
type StoreType = (typeof STORE_TYPES)[number];

function normalizeStoreType(value: unknown): StoreType {
  return STORE_TYPES.includes(value as StoreType) ? (value as StoreType) : "ecommerce";
}

const TEMPLATE_COLORS: Record<string, { primary: string; secondary: string }> = {
  lentera: { primary: "#00535b", secondary: "#8e4e14" },
  nusantara: { primary: "#8e4e14", secondary: "#c47a2c" },
  kopi: { primary: "#4a2c1a", secondary: "#b77946" },
  tekno: { primary: "#174ea6", secondary: "#00c2ff" },
  alam: { primary: "#2f7d32", secondary: "#8fbf68" },
};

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
  const tenantMode = String(formData.get("tenant_mode") ?? "ecommerce"); // "ecommerce" | "landingpage"
  const storeType = normalizeStoreType(formData.get("store_type")); // "ecommerce" | "affiliate" | "dropship"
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
  const templateId = tenantMode === "landingpage"
    ? "landingpage"
    : templatesForPlan(target.code).some((template) => template.id === requestedTemplate)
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
    body: JSON.stringify({ subdomain, name: storeName, store_type: storeType }),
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

  const templateColors = TEMPLATE_COLORS[templateId] ?? { primary: "#00535b", secondary: "#8e4e14" };
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").replace(/[^\d+]/g, "").slice(0, 20);

  // Build initial content_json
  const contentJson: Record<string, unknown> = { tenantMode };
  if (whatsappNumber) contentJson.whatsappNumber = whatsappNumber;
  if (tenantMode === "landingpage" || target.code === "starter") {
    contentJson.navbar = { showTrack: false };
  }

  await fetch(`${POSTGREST_URL}/theme_settings`, {
    method: "POST",
    headers: svcHeaders(),
    body: JSON.stringify({
      tenant_id: tenant.id,
      template_id: templateId,
      primary_color: templateColors.primary,
      secondary_color: templateColors.secondary,
      published_at: new Date().toISOString(),
      ...(Object.keys(contentJson).length > 0 ? { content_json: contentJson } : {}),
    }),
  });

  if (target.plan.priceIdr === 0) {
    return { ok: true, tenantId: tenant.id, subdomain };
  }

  const adminOrigin = process.env.NODE_ENV === "production"
    ? (process.env.ADMIN_PUBLIC_ORIGIN?.trim()
        || (process.env.ADMIN_DOMAIN ? `https://${process.env.ADMIN_DOMAIN}` : "http://localhost:3001"))
    : (process.env.ADMIN_PUBLIC_ORIGIN?.trim() || "http://localhost:3001");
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
