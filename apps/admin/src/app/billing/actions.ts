"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    Prefer: "return=representation",
  };
}

export interface UpgradeResult {
  ok: boolean;
  error?: string;
  newPlan?: string;
}

export async function upgradePlanAction(formData: FormData): Promise<UpgradeResult> {
  const tenantId = String(formData.get("tenant_id") ?? "").trim();
  const newPlanCode = String(formData.get("plan_code") ?? "").trim();

  if (!tenantId || !newPlanCode) {
    return { ok: false, error: "Data tidak lengkap" };
  }

  const validPlans = ["free", "basic", "pro", "business"];
  if (!validPlans.includes(newPlanCode)) {
    return { ok: false, error: "Paket tidak valid" };
  }

  // PATCH subscription's plan_code
  const res = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&status=eq.active`,
    {
      method: "PATCH",
      headers: svcHeaders(),
      body: JSON.stringify({
        plan_code: newPlanCode,
        current_period_start: new Date().toISOString(),
        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Gagal mengubah paket: ${text}` };
  }

  revalidatePath("/billing");
  return { ok: true, newPlan: newPlanCode };
}
