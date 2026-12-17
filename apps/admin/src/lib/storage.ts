import "server-only";
import { randomUUID } from "node:crypto";
import {
  ALLOWED_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  isAllowedImage as validateImage,
  publicMediaPath,
  writePublicObject,
} from "@midsite/storage";

export interface UploadResult {
  bucket: string;
  path: string;
  publicUrl: string;
}

export const ALLOWED_MIME = ALLOWED_IMAGE_MIME;
export const MAX_FILE_SIZE_BYTES = MAX_IMAGE_BYTES;

export function isAllowedImage(mime: string, size: number): boolean {
  return validateImage(mime, size);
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
  const objectPath = `${tenantId}/${productId}/${randomUUID()}.${ext}`;
  const contents = new Uint8Array(await file.arrayBuffer());
  await writePublicObject({ objectKey: objectPath, mimeType: file.type, contents });

  const publicBase = process.env.STOREFRONT_URL ?? "http://localhost:4800";
  const publicUrl = new URL(publicMediaPath(objectPath), publicBase).toString();
  return { bucket: "local", path: objectPath, publicUrl };
}
