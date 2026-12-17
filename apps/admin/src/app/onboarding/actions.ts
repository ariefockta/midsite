"use server";

import { getSessionUser } from "@/lib/session";
import { createBillingCheckout, getBillablePlan, normalizePlanCode } from "@/lib/billing";
import { createTenantWorkspace } from "@/lib/tenant-onboarding";
import { templatesForPlan } from "@midsite/shared/templates";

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
  const tenantMode = String(formData.get("tenant_mode") ?? "ecommerce") === "landingpage"
    ? "landingpage"
    : "ecommerce";
  const storeType = normalizeStoreType(formData.get("store_type")); // "ecommerce" | "affiliate" | "dropship"
  const user = await getSessionUser();
  const userId = user?.id ?? "";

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

  const templateColors = TEMPLATE_COLORS[templateId] ?? { primary: "#00535b", secondary: "#8e4e14" };
  const whatsappNumber = String(formData.get("whatsapp_number") ?? "").replace(/[^\d+]/g, "").slice(0, 20);
  const contentJson: Record<string, unknown> = { tenantMode };
  if (whatsappNumber) contentJson.whatsappNumber = whatsappNumber;
  if (tenantMode === "landingpage" || target.code === "starter") {
    contentJson.navbar = { showTrack: false };
  }

  let created: { tenantId: string; subdomain: string; subscriptionId: string };
  try {
    created = await createTenantWorkspace({
      subdomain,
      name: storeName,
      storeType,
      userId,
      ownerName,
      email: user?.email ?? "",
      phone: ownerPhone,
      planCode: target.code,
      subscriptionStatus: target.plan.priceIdr > 0 ? "pending_payment" : "active",
      templateId,
      primaryColor: templateColors.primary,
      secondaryColor: templateColors.secondary,
      contentJson,
    });
  } catch (error) {
    const dbError = error as { code?: string; constraint?: string };
    if (dbError.code === "23505" && dbError.constraint === "tenant_subdomain_unique") {
      return { ok: false, error: `Subdomain "${subdomain}" sudah dipakai` };
    }
    return { ok: false, error: "Gagal membuat tenant. Periksa koneksi dan skema PostgreSQL." };
  }

  if (target.plan.priceIdr === 0) {
    return { ok: true, tenantId: created.tenantId, subdomain: created.subdomain };
  }

  const adminOrigin = process.env.NODE_ENV === "production"
    ? (process.env.ADMIN_PUBLIC_ORIGIN?.trim()
        || (process.env.ADMIN_DOMAIN ? `https://${process.env.ADMIN_DOMAIN}` : "http://localhost:3001"))
    : (process.env.ADMIN_PUBLIC_ORIGIN?.trim() || "http://localhost:3001");
  try {
    const checkout = await createBillingCheckout({
      tenantId: created.tenantId,
      subscriptionId: created.subscriptionId,
      planCode: target.code,
      purpose: "onboarding",
      customerEmail: user?.email ?? "",
      finishUrl: `${adminOrigin}/billing/success`,
    });
    return { ok: true, tenantId: created.tenantId, subdomain: created.subdomain, paymentUrl: checkout.paymentUrl };
  } catch (error) {
    return {
      ok: false,
      tenantId: created.tenantId,
      subdomain: created.subdomain,
      error: error instanceof Error ? error.message : "Gagal memulai pembayaran",
    };
  }
}
