// Insforge Storage helper untuk upload media produk.
// Endpoint: POST /api/storage/buckets/{bucket}/objects/{path}
//
// Catatan: Insforge Storage memakai signed URL untuk akses publik. Untuk
// MVP, kami pakai bucket `products` yang publik agar URL gambar bisa langsung
// dipakai di storefront. Di production, switch ke bucket privat + signed URL.

import "server-only";
import { getAccessToken } from "./session";

const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";
const PRODUCT_BUCKET = "products";

export interface UploadResult {
  bucket: string;
  path: string;
  publicUrl: string;
}

export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (Req 4.6)

export function isAllowedImage(mime: string, size: number): boolean {
  if (!ALLOWED_MIME.includes(mime as (typeof ALLOWED_MIME)[number])) return false;
  if (size <= 0 || size > MAX_FILE_SIZE_BYTES) return false;
  return true;
}

export async function uploadProductImage(
  tenantId: string,
  productId: string,
  file: File,
): Promise<UploadResult> {
  if (!isAllowedImage(file.type, file.size)) {
    throw new Error(
      `File tidak valid. Gunakan JPG/PNG/WEBP maksimum ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB.`,
    );
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const filename = `${Date.now()}-${randomToken(6)}.${ext}`;
  const objectPath = `${tenantId}/${productId}/${filename}`;

  const userToken = await getAccessToken();
  const auth = userToken ?? INSFORGE_SERVICE_KEY;

  const url = `${INSFORGE_URL}/api/storage/buckets/${PRODUCT_BUCKET}/objects/${encodeURIComponent(objectPath)}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": file.type,
      "x-upsert": "true",
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: buffer,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload gagal (${res.status}): ${text || res.statusText}`);
  }

  return {
    bucket: PRODUCT_BUCKET,
    path: objectPath,
    publicUrl: `${INSFORGE_URL}/api/storage/buckets/${PRODUCT_BUCKET}/objects/${encodeURIComponent(objectPath)}`,
  };
}

function randomToken(len: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
