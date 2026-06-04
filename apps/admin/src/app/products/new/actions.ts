"use server";

import { adminAttachProductImage, adminCreateProduct } from "@/lib/insforge";
import { isAllowedImage, uploadProductImage } from "@/lib/storage";
import { slugify } from "@midsite/domain";
import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export interface CreateProductActionResult {
  ok: boolean;
  tenantId: string;
  error?: string;
  warnings?: string[];
}

export async function createProductAction(
  formData: FormData,
): Promise<CreateProductActionResult> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "");
  const sku = String(formData.get("sku") ?? "").trim();
  const priceRaw = String(formData.get("price_idr") ?? "");
  const publish = formData.get("publish") != null;
  const image = formData.get("image");
  const imageUrl = String(formData.get("image_url") ?? "").trim();

  if (!tenantId || !title || !sku) {
    return { ok: false, tenantId, error: "Field wajib tidak lengkap" };
  }
  const price_idr = Number(priceRaw);
  if (!Number.isFinite(price_idr) || price_idr <= 0) {
    return { ok: false, tenantId, error: "Harga tidak valid" };
  }

  const slug = slugify(title) || `produk-${Date.now()}`;

  let result;
  try {
    result = await adminCreateProduct({
      tenantId,
      slug,
      title,
      description,
      sku,
      price_idr,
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
  return { ok: true, tenantId, warnings: warnings.length ? warnings : undefined };
}
