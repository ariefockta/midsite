"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function createVoucherAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const code = String(formData.get("code") ?? "").toUpperCase().trim();
  const discountType = String(formData.get("discount_type") ?? "percent");
  const discountValue = Number(formData.get("discount_value") ?? 0);
  const minOrderIdr = Number(formData.get("min_order_idr") ?? 0);
  const maxUsage = Number(formData.get("max_usage") ?? 0);
  const expiresAt = String(formData.get("expires_at") ?? "");

  if (!tenantId || !code || !discountValue) return;

  const res = await fetch(`${POSTGREST_URL}/voucher`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      tenant_id: tenantId,
      code,
      discount_type: discountType,
      discount_value: discountValue,
      min_order_idr: minOrderIdr || 0,
      max_usage: maxUsage || null,
      expires_at: expiresAt || null,
      is_active: true,
      usage_count: 0,
    }),
  });

  if (!res.ok) {
    console.error("Failed to create voucher:", res.status, await res.text());
    return;
  }

  revalidatePath("/vouchers");
}

export async function toggleVoucherAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const currentActive = formData.get("is_active") === "true";

  if (!id) return;

  const res = await fetch(`${POSTGREST_URL}/voucher?id=eq.${id}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ is_active: !currentActive }),
  });

  if (!res.ok) {
    console.error("Failed to toggle voucher:", res.status, await res.text());
    return;
  }

  revalidatePath("/vouchers");
}

export async function deleteVoucherAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");

  if (!id) return;

  const res = await fetch(`${POSTGREST_URL}/voucher?id=eq.${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to delete voucher:", res.status, await res.text());
    return;
  }

  revalidatePath("/vouchers");
}
