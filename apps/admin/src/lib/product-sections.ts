// Admin data layer for DROPSHIP product_section rows (migration 041).
// Kept in its own module (not insforge.ts) so it composes cleanly with other
// concurrent additions. Follows the same PostgREST + service-key write pattern
// as apps/admin/src/lib/insforge.ts.

import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export type ProductSectionType = "hero" | "text" | "image" | "cta" | "features" | "faq" | "video";

export const PRODUCT_SECTION_TYPES: ProductSectionType[] = [
  "hero",
  "text",
  "image",
  "features",
  "cta",
  "faq",
  "video",
];

export interface AdminProductSection {
  id: string;
  tenant_id: string;
  product_id: string;
  section_type: ProductSectionType;
  heading: string;
  body: string;
  media_url: string;
  cta_label: string;
  cta_url: string;
  config_json: Record<string, unknown>;
  order_index: number;
  created_at: string;
}

/** Daftar product_section untuk sebuah product, urut order_index. */
export async function adminListProductSections(productId: string): Promise<AdminProductSection[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product_section?product_id=eq.${encodeURIComponent(productId)}&select=*&order=order_index.asc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) {
    console.error(`Failed to list product_section: ${res.status} ${await res.text()}`);
    return [];
  }
  return (await res.json()) as AdminProductSection[];
}

export interface CreateProductSectionInput {
  tenantId: string;
  productId: string;
  sectionType: ProductSectionType;
  heading?: string;
  body?: string;
  mediaUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  configJson?: Record<string, unknown>;
  orderIndex: number;
}

export async function adminCreateProductSection(input: CreateProductSectionInput): Promise<void> {
  const res = await fetch(`${POSTGREST_URL}/product_section`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify({
      tenant_id: input.tenantId,
      product_id: input.productId,
      section_type: input.sectionType,
      heading: input.heading ?? "",
      body: input.body ?? "",
      media_url: input.mediaUrl ?? "",
      cta_label: input.ctaLabel ?? "",
      cta_url: input.ctaUrl ?? "",
      config_json: input.configJson ?? {},
      order_index: Math.min(99, Math.max(0, input.orderIndex)),
    }),
  });
  if (!res.ok) {
    throw new Error(`Gagal membuat section: ${res.status} ${await res.text()}`);
  }
}

export interface UpdateProductSectionInput {
  id: string;
  heading?: string;
  body?: string;
  mediaUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  configJson?: Record<string, unknown>;
  orderIndex?: number;
}

export async function adminUpdateProductSection(input: UpdateProductSectionInput): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (input.heading !== undefined) patch.heading = input.heading;
  if (input.body !== undefined) patch.body = input.body;
  if (input.mediaUrl !== undefined) patch.media_url = input.mediaUrl;
  if (input.ctaLabel !== undefined) patch.cta_label = input.ctaLabel;
  if (input.ctaUrl !== undefined) patch.cta_url = input.ctaUrl;
  if (input.configJson !== undefined) patch.config_json = input.configJson;
  if (input.orderIndex !== undefined) patch.order_index = Math.min(99, Math.max(0, input.orderIndex));
  if (Object.keys(patch).length === 0) return;

  const res = await fetch(
    `${POSTGREST_URL}/product_section?id=eq.${encodeURIComponent(input.id)}`,
    {
      method: "PATCH",
      headers: { ...authHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify(patch),
    },
  );
  if (!res.ok) {
    throw new Error(`Gagal memperbarui section: ${res.status} ${await res.text()}`);
  }
}

export async function adminDeleteProductSection(id: string): Promise<void> {
  const res = await fetch(
    `${POSTGREST_URL}/product_section?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE", headers: authHeaders() },
  );
  if (!res.ok) {
    throw new Error(`Gagal menghapus section: ${res.status} ${await res.text()}`);
  }
}
