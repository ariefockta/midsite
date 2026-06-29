"use server";

import { revalidatePath } from "next/cache";
import { getPlanById } from "@midsite/shared/plans";
import { serviceHeaders } from "@/lib/postgrest";
import { getSuperadminSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function audit(action: string, tenantId: string, after: Record<string, unknown>) {
  await fetch(`${POSTGREST_URL}/audit_log`, {
    method: "POST",
    headers: serviceHeaders(),
    body: JSON.stringify({
      tenant_id: tenantId,
      actor_kind: "system",
      action,
      resource_type: "tenant",
      resource_id: tenantId,
      after,
    }),
  });
}

async function authorized(): Promise<boolean> {
  return Boolean(await getSuperadminSession());
}

export async function updateMerchantSubscriptionAction(formData: FormData): Promise<void> {
  if (!(await authorized())) throw new Error("Unauthorized");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!tenantId || !["pending_payment", "active", "past_due", "cancelled"].includes(status)) return;
  const response = await fetch(`${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}`, {
    method: "PATCH",
    headers: serviceHeaders(),
    body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) throw new Error(`Gagal mengubah status langganan: ${await response.text()}`);
  await audit("superadmin_subscription_status_changed", tenantId, { status });
  revalidatePath(`/merchants/${tenantId}`);
  revalidatePath("/subscriptions");
}

export async function changeMerchantPlanAction(formData: FormData): Promise<void> {
  if (!(await authorized())) throw new Error("Unauthorized");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const planCode = String(formData.get("plan_code") ?? "");
  if (!tenantId || !["starter", "pro", "business"].includes(planCode)) return;
  const plan = getPlanById(planCode);
  const existing = await fetch(`${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id&limit=1`, {
    headers: serviceHeaders(),
    cache: "no-store",
  });
  const rows = existing.ok ? await existing.json() : [];
  const payload = {
    plan_code: planCode,
    status: "active",
    current_period_start: plan.priceIdr > 0 ? new Date().toISOString().slice(0, 10) : null,
    current_period_end: plan.priceIdr > 0 ? new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) : null,
    updated_at: new Date().toISOString(),
  };
  const response = await fetch(rows.length > 0
    ? `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}`
    : `${POSTGREST_URL}/subscription`, {
    method: rows.length > 0 ? "PATCH" : "POST",
    headers: serviceHeaders(),
    body: JSON.stringify(rows.length > 0 ? payload : { tenant_id: tenantId, ...payload }),
  });
  if (!response.ok) throw new Error(`Gagal mengubah paket: ${await response.text()}`);
  await audit("superadmin_plan_changed", tenantId, { plan_code: planCode, manual_override: true });
  revalidatePath(`/merchants/${tenantId}`);
  revalidatePath("/subscriptions");
}

export async function extendMerchantSubscriptionAction(formData: FormData): Promise<void> {
  if (!(await authorized())) throw new Error("Unauthorized");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const days = Math.max(1, Math.min(365, Number(formData.get("days") ?? 30)));
  if (!tenantId) return;
  const response = await fetch(`${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}`, {
    method: "PATCH",
    headers: serviceHeaders(),
    body: JSON.stringify({
      status: "active",
      current_period_end: new Date(Date.now() + days * 86400000).toISOString().slice(0, 10),
      updated_at: new Date().toISOString(),
    }),
  });
  if (!response.ok) throw new Error(`Gagal memperpanjang langganan: ${await response.text()}`);
  await audit("superadmin_subscription_extended", tenantId, { days });
  revalidatePath(`/merchants/${tenantId}`);
  revalidatePath("/subscriptions");
}
