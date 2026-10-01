"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/session";
import { getCurrentTenantContext } from "@/lib/rbac";
import { createBillingCheckout, getBillablePlan, normalizePlanCode } from "@/lib/billing";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function headers(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

export interface UpgradeResult {
  ok: boolean;
  error?: string;
  newPlan?: string;
  paymentUrl?: string | null;
}

export async function upgradePlanAction(formData: FormData): Promise<UpgradeResult> {
  const ctx = await getCurrentTenantContext();
  if (ctx.role !== "owner" || !ctx.tenant) return { ok: false, error: "Tidak punya izin" };

  const tenantId = String(formData.get("tenant_id") ?? "").trim();
  const requestedPlan = normalizePlanCode(String(formData.get("plan_code") ?? "").trim());
  if (tenantId !== ctx.tenant.id) return { ok: false, error: "Tenant tidak valid" };

  let target;
  try {
    target = getBillablePlan(requestedPlan);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Paket tidak valid" };
  }

  const subRes = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,plan_code,status&limit=1`,
    { headers: headers(), cache: "no-store" },
  );
  const subscription = subRes.ok ? (await subRes.json())[0] : null;
  if (!subscription) return { ok: false, error: "Subscription tenant tidak ditemukan" };
  if (subscription.plan_code === target.code && subscription.status === "active") {
    return { ok: false, error: "Paket tersebut sudah aktif" };
  }

  if (target.plan.priceIdr === 0) {
    const res = await fetch(`${POSTGREST_URL}/subscription?id=eq.${subscription.id}`, {
      method: "PATCH",
      headers: headers(),
      body: JSON.stringify({
        plan_code: target.code,
        status: "active",
        current_period_start: null,
        current_period_end: null,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) return { ok: false, error: "Gagal mengubah paket" };
    revalidatePath("/billing");
    return { ok: true, newPlan: target.code };
  }

  const user = await getSessionUser();
  const adminOrigin = process.env.NODE_ENV === "production"
    ? (process.env.ADMIN_PUBLIC_ORIGIN?.trim()
        || (process.env.ADMIN_DOMAIN ? `https://${process.env.ADMIN_DOMAIN}` : "http://localhost:3001"))
    : (process.env.ADMIN_PUBLIC_ORIGIN?.trim() || "http://localhost:3001");
  try {
    const checkout = await createBillingCheckout({
      tenantId,
      subscriptionId: subscription.id,
      planCode: target.code,
      purpose: "upgrade",
      customerEmail: user?.email ?? "",
      finishUrl: `${adminOrigin}/billing/success`,
    });
    return { ok: true, newPlan: target.code, paymentUrl: checkout.paymentUrl };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Gagal memulai pembayaran" };
  }
}
