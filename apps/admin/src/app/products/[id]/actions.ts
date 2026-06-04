"use server";

import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function addVariantAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const sku = String(formData.get("sku") ?? "");
  const title = String(formData.get("title") ?? "");
  const priceIdr = Number(formData.get("price_idr") ?? 0);
  const stock = Number(formData.get("stock") ?? 0);

  if (!productId || !tenantId || !sku || !title) return;

  const res = await fetch(`${POSTGREST_URL}/variant`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      tenant_id: tenantId,
      product_id: productId,
      sku,
      title,
      price_idr: priceIdr,
      stock,
      is_active: true,
    }),
  });

  if (!res.ok) {
    console.error("Failed to add variant:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
}

export async function deleteVariantAction(formData: FormData): Promise<void> {
  const variantId = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");

  if (!variantId) return;

  const res = await fetch(`${POSTGREST_URL}/variant?id=eq.${variantId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to delete variant:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
}
