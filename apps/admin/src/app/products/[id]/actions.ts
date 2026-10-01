"use server";

import { revalidatePath } from "next/cache";
import { adminAttachProductImage } from "@/lib/insforge";
import { isAllowedImage, uploadProductImage } from "@/lib/storage";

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
  const weightGram = Number(formData.get("weight_gram") ?? 1000);
  const lengthCm = Number(formData.get("length_cm") ?? 10);
  const widthCm = Number(formData.get("width_cm") ?? 10);
  const heightCm = Number(formData.get("height_cm") ?? 10);

  if (!productId || !tenantId || !sku || !title) return;

  const res = await fetch(`${POSTGREST_URL}/variant`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      tenant_id: tenantId,
      product_id: productId,
      sku,
      title,
      price_idr: priceIdr || 1,
      weight_gram: Math.max(1, Math.round(weightGram) || 1000),
      length_cm: Math.max(1, Math.ceil(lengthCm) || 10),
      width_cm: Math.max(1, Math.ceil(widthCm) || 10),
      height_cm: Math.max(1, Math.ceil(heightCm) || 10),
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

export async function updateVariantShippingAction(formData: FormData): Promise<void> {
  const variantId = String(formData.get("variant_id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  const weightGram = Number(formData.get("weight_gram") ?? 0);
  const lengthCm = Number(formData.get("length_cm") ?? 0);
  const widthCm = Number(formData.get("width_cm") ?? 0);
  const heightCm = Number(formData.get("height_cm") ?? 0);
  if (
    !variantId ||
    !productId ||
    !Number.isFinite(weightGram) || weightGram < 1 ||
    !Number.isFinite(lengthCm) || lengthCm < 1 ||
    !Number.isFinite(widthCm) || widthCm < 1 ||
    !Number.isFinite(heightCm) || heightCm < 1
  ) return;

  const response = await fetch(
    `${POSTGREST_URL}/variant?id=eq.${encodeURIComponent(variantId)}`,
    {
      method: "PATCH",
      headers: { ...authHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify({
        weight_gram: Math.round(weightGram),
        length_cm: Math.ceil(lengthCm),
        width_cm: Math.ceil(widthCm),
        height_cm: Math.ceil(heightCm),
      }),
    },
  );
  if (!response.ok) {
    console.error("Failed to update variant shipping data:", response.status, await response.text());
    return;
  }
  revalidatePath(`/products/${productId}`);
}

export async function updateProductCategoryAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const categoryId = String(formData.get("category_id") ?? "").trim();

  if (!productId) return;

  const res = await fetch(`${POSTGREST_URL}/product?id=eq.${productId}`, {
    method: "PATCH",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      category_id: categoryId || null,
    }),
  });

  if (!res.ok) {
    console.error("Failed to update product category:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
}

export async function updateProductAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const status = String(formData.get("status") ?? "draft") === "published" ? "published" : "draft";

  if (!productId || !title) return;

  const res = await fetch(`${POSTGREST_URL}/product?id=eq.${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      title,
      description,
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
    }),
  });

  if (!res.ok) {
    console.error("Failed to update product:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
}

export async function addProductImageAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const title = String(formData.get("title") ?? "");
  const image = formData.get("image");

  if (!productId || !tenantId || !(image instanceof File) || image.size <= 0) return;
  if (!isAllowedImage(image.type, image.size)) return;

  try {
    const upload = await uploadProductImage(tenantId, productId, image);
    await adminAttachProductImage({
      tenantId,
      productId,
      bucket: upload.bucket,
      objectPath: upload.path,
      publicUrl: upload.publicUrl,
      altText: title,
      orderIndex: Date.now(),
    });
  } catch (e) {
    console.error("Failed to add product image:", e);
  }

  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
}

const AFFILIATE_MARKETPLACES = ["shopee", "tokopedia", "lazada", "tiktok", "other"] as const;
type AffiliateMarketplace = (typeof AFFILIATE_MARKETPLACES)[number];

function normalizeMarketplace(raw: string): AffiliateMarketplace {
  return (AFFILIATE_MARKETPLACES as readonly string[]).includes(raw)
    ? (raw as AffiliateMarketplace)
    : "other";
}

function clampOrderIndex(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.min(99, Math.max(0, Math.round(raw)));
}

export async function addAffiliateLinkAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const marketplace = normalizeMarketplace(String(formData.get("marketplace") ?? "other"));
  const label = String(formData.get("label") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const icon = String(formData.get("icon") ?? "").trim();
  const orderIndex = clampOrderIndex(Number(formData.get("order_index") ?? 0));

  if (!productId || !tenantId || !url) return;

  const res = await fetch(`${POSTGREST_URL}/affiliate_link`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      tenant_id: tenantId,
      product_id: productId,
      marketplace,
      label,
      url,
      icon,
      order_index: orderIndex,
    }),
  });

  if (!res.ok) {
    console.error("Failed to add affiliate link:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
}

export async function updateAffiliateLinkAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  const marketplace = normalizeMarketplace(String(formData.get("marketplace") ?? "other"));
  const label = String(formData.get("label") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const icon = String(formData.get("icon") ?? "").trim();
  const orderIndex = clampOrderIndex(Number(formData.get("order_index") ?? 0));

  if (!id || !productId || !url) return;

  const res = await fetch(`${POSTGREST_URL}/affiliate_link?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      marketplace,
      label,
      url,
      icon,
      order_index: orderIndex,
    }),
  });

  if (!res.ok) {
    console.error("Failed to update affiliate link:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
}

export async function deleteAffiliateLinkAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const productId = String(formData.get("product_id") ?? "");

  if (!id) return;

  const res = await fetch(`${POSTGREST_URL}/affiliate_link?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to delete affiliate link:", res.status, await res.text());
    return;
  }

  revalidatePath(`/products/${productId}`);
}
