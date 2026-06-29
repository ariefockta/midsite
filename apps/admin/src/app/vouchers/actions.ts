"use server";

import { revalidatePath } from "next/cache";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function createVoucherAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;
  const tenantId = String(formData.get("tenant_id") ?? "");
  const code = String(formData.get("code") ?? "").toUpperCase().trim();
  const discountType = String(formData.get("discount_type") ?? "percent");
  const discountValue = Number(formData.get("discount_value") ?? 0);
  const minPurchaseIdr = Number(formData.get("min_order_idr") ?? 0);
  const usageLimit = Number(formData.get("max_usage") ?? 1);
  const expiresAtRaw = String(formData.get("expires_at") ?? "").trim();

  if (!tenantId || tenantId !== ctx.tenant.id || !code || !discountValue) return;
  const quota = await getTenantQuota(ctx.tenant.id);
  if (!hasFeature(quota.planId, "voucher")) return;

  // starts_at and ends_at are both NOT NULL in the voucher table
  const now = new Date().toISOString();
  let endsAt: string;
  if (expiresAtRaw && expiresAtRaw !== "null" && expiresAtRaw !== "undefined") {
    endsAt = new Date(expiresAtRaw).toISOString();
  } else {
    // Default: 1 year from now
    const oneYear = new Date();
    oneYear.setFullYear(oneYear.getFullYear() + 1);
    endsAt = oneYear.toISOString();
  }

  const body: Record<string, unknown> = {
    tenant_id: tenantId,
    code,
    discount_type: discountType,
    discount_value: discountValue,
    min_purchase_idr: minPurchaseIdr || 0,
    usage_limit: usageLimit > 0 ? usageLimit : 1,
    usage_count: 0,
    starts_at: now,
    ends_at: endsAt,
  };

  const res = await fetch(`${POSTGREST_URL}/voucher`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    console.error("Failed to create voucher:", res.status, await res.text());
    return;
  }

  revalidatePath("/vouchers");
}

export async function toggleVoucherAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;
  const id = String(formData.get("id") ?? "");
  const currentEndsAt = String(formData.get("ends_at") ?? "");

  if (!id) return;
  const checkRes = await fetch(
    `${POSTGREST_URL}/voucher?id=eq.${encodeURIComponent(id)}&tenant_id=eq.${encodeURIComponent(ctx.tenant.id)}&select=id&limit=1`,
    { headers: authHeaders(), cache: "no-store" },
  );
  const rows = checkRes.ok ? await checkRes.json() : [];
  if (!rows[0]) return;

  // Determine new ends_at based on current status
  const now = new Date();
  const endsAt = currentEndsAt ? new Date(currentEndsAt) : now;
  const isCurrentlyActive = endsAt > now;

  let newEndsAt: string;
  if (isCurrentlyActive) {
    // Deactivate: set ends_at to now
    newEndsAt = now.toISOString();
  } else {
    // Reactivate: set ends_at to 1 year from now
    const oneYear = new Date();
    oneYear.setFullYear(oneYear.getFullYear() + 1);
    newEndsAt = oneYear.toISOString();
  }

  const res = await fetch(`${POSTGREST_URL}/voucher?id=eq.${encodeURIComponent(id)}&tenant_id=eq.${encodeURIComponent(ctx.tenant.id)}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ ends_at: newEndsAt }),
  });

  if (!res.ok) {
    console.error("Failed to toggle voucher:", res.status, await res.text());
    return;
  }

  revalidatePath("/vouchers");
}

export async function deleteVoucherAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;
  const id = String(formData.get("id") ?? "");

  if (!id) return;

  const res = await fetch(`${POSTGREST_URL}/voucher?id=eq.${encodeURIComponent(id)}&tenant_id=eq.${encodeURIComponent(ctx.tenant.id)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to delete voucher:", res.status, await res.text());
    return;
  }

  revalidatePath("/vouchers");
}
