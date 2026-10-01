"use server";

import { revalidatePath } from "next/cache";
import {
  adminCreateProductSection,
  adminDeleteProductSection,
  adminListProductSections,
  adminUpdateProductSection,
  PRODUCT_SECTION_TYPES,
  type ProductSectionType,
} from "@/lib/product-sections";

function isSectionType(v: string): v is ProductSectionType {
  return (PRODUCT_SECTION_TYPES as string[]).includes(v);
}

/** Parse the optional config_json textarea; invalid JSON falls back to {} so a
 *  typo never throws away the rest of the form. */
function parseConfig(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export async function addSectionAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const sectionTypeRaw = String(formData.get("section_type") ?? "");
  if (!productId || !tenantId || !isSectionType(sectionTypeRaw)) return;

  // Append after the current last section.
  const existing = await adminListProductSections(productId);
  const nextIndex = existing.length
    ? Math.min(99, Math.max(...existing.map((s) => s.order_index)) + 1)
    : 0;

  await adminCreateProductSection({
    tenantId,
    productId,
    sectionType: sectionTypeRaw,
    heading: String(formData.get("heading") ?? ""),
    body: String(formData.get("body") ?? ""),
    mediaUrl: String(formData.get("media_url") ?? ""),
    ctaLabel: String(formData.get("cta_label") ?? ""),
    ctaUrl: String(formData.get("cta_url") ?? ""),
    configJson: parseConfig(String(formData.get("config_json") ?? "")),
    orderIndex: nextIndex,
  });

  revalidatePath(`/products/${productId}`);
}

export async function updateSectionAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const id = String(formData.get("id") ?? "");
  if (!productId || !id) return;

  await adminUpdateProductSection({
    id,
    heading: String(formData.get("heading") ?? ""),
    body: String(formData.get("body") ?? ""),
    mediaUrl: String(formData.get("media_url") ?? ""),
    ctaLabel: String(formData.get("cta_label") ?? ""),
    ctaUrl: String(formData.get("cta_url") ?? ""),
    configJson: parseConfig(String(formData.get("config_json") ?? "")),
  });

  revalidatePath(`/products/${productId}`);
}

export async function deleteSectionAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const id = String(formData.get("id") ?? "");
  if (!productId || !id) return;

  await adminDeleteProductSection(id);
  revalidatePath(`/products/${productId}`);
}

/** Reorder by swapping order_index with the adjacent section (up/down). */
export async function moveSectionAction(formData: FormData): Promise<void> {
  const productId = String(formData.get("product_id") ?? "");
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "");
  if (!productId || !id || (direction !== "up" && direction !== "down")) return;

  const sections = await adminListProductSections(productId);
  const idx = sections.findIndex((s) => s.id === id);
  if (idx === -1) return;
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sections.length) return;

  const current = sections[idx]!;
  const neighbor = sections[swapIdx]!;

  // Swap their order_index values.
  await Promise.all([
    adminUpdateProductSection({ id: current.id, orderIndex: neighbor.order_index }),
    adminUpdateProductSection({ id: neighbor.id, orderIndex: current.order_index }),
  ]);

  revalidatePath(`/products/${productId}`);
}
