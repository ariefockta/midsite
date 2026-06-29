"use server";

import { adminAttachProductImage, adminCreateProduct } from "@/lib/insforge";
import { isAllowedImage, uploadProductImage } from "@/lib/storage";
import { getTenantQuota } from "@/lib/quota";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { slugify } from "@midsite/domain";
import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export interface CreateProductActionResult {
  ok: boolean;
  tenantId: string;
  productId?: string;
  error?: string;
  warnings?: string[];
}

export async function createProductAction(
  formData: FormData,
): Promise<CreateProductActionResult> {
  const ctx = await getCurrentTenantContext();
  const tenantId = String(formData.get("tenant_id") ?? "");
  const categoryId = String(formData.get("category_id") ?? "").trim() || null;
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "");
  const sku = String(formData.get("sku") ?? "").trim();
  const priceRaw = String(formData.get("price_idr") ?? "");
  const weightGram = Number(formData.get("weight_gram") ?? 1000);
  const lengthCm = Number(formData.get("length_cm") ?? 10);
  const widthCm = Number(formData.get("width_cm") ?? 10);
  const heightCm = Number(formData.get("height_cm") ?? 10);
  const publish = formData.get("publish") != null;
  const image = formData.get("image");
  const imageUrl = String(formData.get("image_url") ?? "").trim();
  const hasCustomVariants = formData.get("has_custom_variants") === "true";

  if (!tenantId || !title || !sku) {
    return { ok: false, tenantId, error: "Field wajib tidak lengkap" };
  }
  if (!ctx.tenant || !hasMinRole(ctx.role, "staff") || tenantId !== ctx.tenant.id) {
    return { ok: false, tenantId, error: "Akses tenant tidak valid" };
  }
  const quota = await getTenantQuota(ctx.tenant.id);
  if (!quota.canAddProduct) {
    return {
      ok: false,
      tenantId,
      error: `Kuota produk paket ${quota.plan.name} sudah tercapai`,
    };
  }
  const price_idr = Number(priceRaw);
  if (!Number.isFinite(price_idr) || price_idr <= 0) {
    return { ok: false, tenantId, error: "Harga tidak valid" };
  }
  if (
    !Number.isFinite(weightGram) || weightGram < 1 ||
    !Number.isFinite(lengthCm) || lengthCm < 1 ||
    !Number.isFinite(widthCm) || widthCm < 1 ||
    !Number.isFinite(heightCm) || heightCm < 1
  ) {
    return { ok: false, tenantId, error: "Berat dan dimensi produk wajib lebih dari 0" };
  }

  const slug = slugify(title) || `produk-${Date.now()}`;

  let result;
  try {
    result = await adminCreateProduct({
      tenantId,
      categoryId,
      slug,
      title,
      description,
      sku,
      price_idr,
      weight_gram: Math.round(weightGram),
      length_cm: Math.ceil(lengthCm),
      width_cm: Math.ceil(widthCm),
      height_cm: Math.ceil(heightCm),
      publish,
    });
  } catch (e) {
    return {
      ok: false,
      tenantId,
      error: e instanceof Error ? e.message : "Gagal membuat produk",
    };
  }

  const warnings: string[] = [];

  if (hasCustomVariants) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (INSFORGE_SERVICE_KEY) headers.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
      await fetch(`${POSTGREST_URL}/variant?id=eq.${encodeURIComponent(result.variantId)}`, {
        method: "DELETE",
        headers,
      });
    } catch {
      warnings.push("Varian default gagal dihapus.");
    }
  }

  // Handle image from the local upload API (image_url field from client-side upload)
  if (imageUrl) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (INSFORGE_SERVICE_KEY) headers.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;

      await fetch(`${POSTGREST_URL}/product_image`, {
        method: "POST",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({
          tenant_id: tenantId,
          product_id: result.productId,
          bucket: "local",
          object_path: imageUrl,
          public_url: imageUrl,
          alt_text: title,
          order_index: 0,
        }),
      });
    } catch (e) {
      warnings.push(
        e instanceof Error
          ? `Gambar tidak tersimpan: ${e.message}`
          : "Gambar tidak tersimpan.",
      );
    }
  }
  // Fallback: handle File-based upload (legacy path via form file input)
  else if (image instanceof File && image.size > 0) {
    if (!isAllowedImage(image.type, image.size)) {
      warnings.push(
        "Gambar tidak diunggah: format harus JPG/PNG/WEBP dan maksimum 5 MB.",
      );
    } else {
      try {
        const upload = await uploadProductImage(tenantId, result.productId, image);
        await adminAttachProductImage({
          tenantId,
          productId: result.productId,
          bucket: upload.bucket,
          objectPath: upload.path,
          publicUrl: upload.publicUrl,
          orderIndex: 0,
        });
      } catch (e) {
        warnings.push(
          e instanceof Error
            ? `Gambar tidak terunggah: ${e.message}`
            : "Gambar tidak terunggah.",
        );
      }
    }
  }

  revalidatePath("/products");
  return { ok: true, tenantId, productId: result.productId, warnings: warnings.length ? warnings : undefined };
}
