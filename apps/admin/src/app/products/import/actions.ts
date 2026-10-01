"use server";

import { adminCreateProduct } from "@/lib/insforge";
import { getAiFormatter, type ParsedProduct } from "@/lib/ai/provider";
import { getTenantQuota } from "@/lib/quota";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { slugify } from "@midsite/domain";
import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

// Defaults mirror apps/admin/src/app/products/new/actions.ts for fields the
// pasted text does not provide. The merchant edits these after reviewing the
// created DRAFT products (weight/dimensions matter only for shipping, which is
// set on publish). Price defaults to 0 when none was detected.
const DEFAULT_WEIGHT_GRAM = 1000;
const DEFAULT_DIM_CM = 10;

export interface PreviewResult {
  ok: boolean;
  tenantId: string;
  provider?: string;
  products?: ParsedProduct[];
  error?: string;
}

export interface CreateResult {
  ok: boolean;
  tenantId: string;
  created: number;
  skipped: number;
  skippedReasons?: string[];
  error?: string;
}

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

/** Fetch the set of product slugs already in use for a tenant (lowercased). */
async function existingSlugs(tenantId: string): Promise<Set<string>> {
  try {
    const res = await fetch(
      `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=slug`,
      { headers: authHeaders(), cache: "no-store" },
    );
    if (!res.ok) return new Set();
    const rows = (await res.json()) as Array<{ slug?: string }>;
    return new Set(rows.map((r) => (r.slug ?? "").toLowerCase()).filter(Boolean));
  } catch {
    return new Set();
  }
}

/**
 * Derive a unique slug from a title, deduped against `used` (existing + already
 * assigned in this batch). Appends -2, -3, ... on collision. Mutates `used`.
 */
function uniqueSlug(title: string, used: Set<string>): string {
  const base = slugify(title) || "produk";
  let candidate = base;
  let n = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  used.add(candidate);
  return candidate;
}

/**
 * Validate access + quota and run the active AI formatter over the pasted text.
 * Read-only: writes NOTHING. The caller reviews the result before confirming.
 */
export async function previewImportAction(formData: FormData): Promise<PreviewResult> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const rawText = String(formData.get("raw_text") ?? "");

  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "staff") || tenantId !== ctx.tenant.id) {
    return { ok: false, tenantId, error: "Akses tenant tidak valid" };
  }
  if (!rawText.trim()) {
    return { ok: false, tenantId, error: "Teks produk kosong" };
  }

  const formatter = getAiFormatter();
  let products: ParsedProduct[];
  try {
    products = await formatter.formatProducts(rawText);
  } catch (e) {
    return {
      ok: false,
      tenantId,
      provider: formatter.provider,
      error: e instanceof Error ? e.message : "Gagal memformat teks",
    };
  }

  if (products.length === 0) {
    return {
      ok: false,
      tenantId,
      provider: formatter.provider,
      error: "Tidak ada produk yang bisa dikenali dari teks tersebut",
    };
  }

  return { ok: true, tenantId, provider: formatter.provider, products };
}

/**
 * Confirm step: create each reviewed ParsedProduct as a DRAFT product via
 * adminCreateProduct (reusing the canonical insertion path -- no ad-hoc
 * insert). Slugs are deduped per tenant. Returns created/skipped counts.
 *
 * The products are passed back as JSON in the `products` form field so the user
 * reviews exactly what gets written (preview -> confirm gate).
 */
export async function confirmImportAction(formData: FormData): Promise<CreateResult> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const productsJson = String(formData.get("products") ?? "[]");

  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "staff") || tenantId !== ctx.tenant.id) {
    return { ok: false, tenantId, created: 0, skipped: 0, error: "Akses tenant tidak valid" };
  }

  let parsed: ParsedProduct[];
  try {
    const raw = JSON.parse(productsJson) as unknown;
    parsed = Array.isArray(raw) ? (raw as ParsedProduct[]) : [];
  } catch {
    return { ok: false, tenantId, created: 0, skipped: 0, error: "Data produk tidak valid" };
  }
  if (parsed.length === 0) {
    return { ok: false, tenantId, created: 0, skipped: 0, error: "Tidak ada produk untuk dibuat" };
  }

  const quota = await getTenantQuota(ctx.tenant.id);
  const used = await existingSlugs(tenantId);

  let created = 0;
  let skipped = 0;
  const skippedReasons: string[] = [];
  // Track remaining headroom when the plan caps product count (-1 = unlimited).
  const unlimited = quota.plan.maxProducts === -1;
  let remaining = unlimited ? Number.POSITIVE_INFINITY : quota.plan.maxProducts - quota.productCount;

  for (const p of parsed) {
    const title = (p?.title ?? "").trim();
    if (!title) {
      skipped += 1;
      skippedReasons.push("Judul kosong — dilewati");
      continue;
    }
    if (remaining <= 0) {
      skipped += 1;
      skippedReasons.push(`"${title}" — kuota paket ${quota.plan.name} tercapai`);
      continue;
    }

    const slug = uniqueSlug(title, used);
    const price = typeof p.priceIdr === "number" && Number.isFinite(p.priceIdr) && p.priceIdr > 0
      ? Math.round(p.priceIdr)
      : 0;

    try {
      await adminCreateProduct({
        tenantId,
        categoryId: null, // category resolution deferred (see follow-ups)
        slug,
        title,
        description: (p.description ?? "").trim(),
        sku: slug.toUpperCase().slice(0, 32),
        price_idr: price,
        weight_gram: DEFAULT_WEIGHT_GRAM,
        length_cm: DEFAULT_DIM_CM,
        width_cm: DEFAULT_DIM_CM,
        height_cm: DEFAULT_DIM_CM,
        publish: false, // always DRAFT — merchant reviews/publishes later
      });
      created += 1;
      remaining -= 1;
    } catch (e) {
      skipped += 1;
      skippedReasons.push(
        `"${title}" — ${e instanceof Error ? e.message : "gagal dibuat"}`,
      );
    }
  }

  revalidatePath("/products");
  return {
    ok: true,
    tenantId,
    created,
    skipped,
    skippedReasons: skippedReasons.length ? skippedReasons : undefined,
  };
}
