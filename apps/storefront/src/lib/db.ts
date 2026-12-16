// Storefront database access via PostgREST fetch (replaces insforge.ts).
// Edge-safe — tidak pakai pg / node:util/types.
import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:4801";

export type StoreType = "ecommerce" | "affiliate" | "dropship";

export interface TenantInfo {
  id: string;
  subdomain: string;
  name: string;
  store_type: StoreType;
}

export function parseSubdomainFromHost(host: string | null): string | null {
  if (!host) return null;
  const noPort = host.split(":")[0] ?? host;
  const parts = noPort.split(".");
  if (parts.length < 2) return null;
  const sub = parts[0];
  if (!sub || sub === "www") return null;
  return sub.toLowerCase();
}

async function fetchFromPostgrest<T>(path: string): Promise<T> {
  const res = await fetch(`${POSTGREST_URL}${path}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Prefer: "return=representation",
    },
  });
  if (!res.ok) {
    throw new Error(`PostgREST ${path}: ${res.status} ${await res.text()}`);
  }
  return res.json();
}

export async function fetchTenantBySubdomain(subdomain: string): Promise<TenantInfo | null> {
  const rows = await fetchFromPostgrest<Array<Partial<TenantInfo>>>(
    `/tenant?select=id,subdomain,name,store_type&subdomain=eq.${encodeURIComponent(subdomain)}&limit=1`,
  );
  return normalizeTenant(rows[0]);
}

function normalizeTenant(row: Partial<TenantInfo> | undefined): TenantInfo | null {
  if (!row || !row.id || !row.subdomain) return null;
  const storeType: StoreType =
    row.store_type === "affiliate" || row.store_type === "dropship"
      ? row.store_type
      : "ecommerce";
  return {
    id: row.id,
    subdomain: row.subdomain,
    name: row.name ?? "",
    store_type: storeType,
  };
}

export async function fetchTenantByCustomHost(host: string): Promise<TenantInfo | null> {
  const cleanHost = host.split(":")[0]?.toLowerCase() ?? "";
  if (!cleanHost) return null;
  const rows = await fetchFromPostgrest<Array<{ tenant: Partial<TenantInfo> | null }>>(
    `/custom_domain?select=tenant(id,subdomain,name,store_type)&host=eq.${encodeURIComponent(cleanHost)}&status=eq.active&limit=1`,
  );
  return normalizeTenant(rows[0]?.tenant ?? undefined);
}

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

export interface PublicProduct {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: { name: string; slug: string } | null;
  size_guide_enabled: boolean;
  size_guide_json: Array<{ label: string; measurements: Array<{ size: string; value: string }> }>;
  variants: Array<{
    id: string;
    sku: string;
    title: string;
    price_idr: number;
    compare_at_price: number | null;
    image_url: string | null;
    weight_gram: number;
    length_cm: number;
    width_cm: number;
    height_cm: number;
  }>;
  ratingAverage: number;
  ratingCount: number;
  soldCount: number;
}

interface ProductRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  size_guide_enabled: boolean;
  size_guide_json: unknown;
  category: { name: string; slug: string } | null;
  product_image: Array<{ public_url: string; order_index: number }>;
  variant: Array<{
    id: string;
    sku: string;
    title: string;
    price_idr: number;
    compare_at_price: number | null;
    image_url: string | null;
    weight_gram: number;
    length_cm: number;
    width_cm: number;
    height_cm: number;
  }>;
}

interface OrderItemRow {
  variant_id: string;
  quantity: number;
  order: { status: string } | null;
}

interface ReviewRow {
  product_id: string;
  rating: number;
}

export async function listPublishedProducts(tenantId: string): Promise<PublicProduct[]> {
  const products = await fetchFromPostgrest<ProductRow[]>(
    `/product?select=id,slug,title,description,size_guide_enabled,size_guide_json,category(name,slug),product_image(public_url,order_index),variant(*)&tenant_id=eq.${tenantId}&status=eq.published&order=published_at.desc`,
  );

  const orderItems = await fetchFromPostgrest<OrderItemRow[]>(
    `/order_item?select=variant_id,quantity,order(status)&tenant_id=eq.${tenantId}`,
  );

  const paidStatuses = new Set(["paid", "packed", "shipped", "delivered"]);
  const soldByVariant = new Map<string, number>();
  for (const item of orderItems) {
    if (item.order && paidStatuses.has(item.order.status) && item.variant_id) {
      soldByVariant.set(item.variant_id, (soldByVariant.get(item.variant_id) ?? 0) + item.quantity);
    }
  }

  const reviews = await fetchFromPostgrest<ReviewRow[]>(
    `/product_review?select=product_id,rating&tenant_id=eq.${tenantId}&status=eq.published`,
  );
  const reviewsByProduct = new Map<string, { sum: number; count: number }>();
  for (const r of reviews) {
    const cur = reviewsByProduct.get(r.product_id) ?? { sum: 0, count: 0 };
    cur.sum += r.rating;
    cur.count += 1;
    reviewsByProduct.set(r.product_id, cur);
  }

  return products.map((r) => {
    const variants = (r.variant ?? []).map((variant) => ({ ...variant, image_url: normalizePublicUrl(variant.image_url) }));
    const visibleVariants =
      variants.length > 1
        ? variants.filter((variant) => variant.title.toLowerCase() !== "default")
        : variants;

    const review = reviewsByProduct.get(r.id);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description ?? "",
      imageUrl: normalizePublicUrl(r.product_image?.[0]?.public_url),
      category: r.category ?? null,
      size_guide_enabled: r.size_guide_enabled ?? false,
      size_guide_json: Array.isArray(r.size_guide_json) ? r.size_guide_json : [],
      variants: visibleVariants,
      ratingAverage: review ? review.sum / review.count : 0,
      ratingCount: review ? review.count : 0,
      soldCount: variants.reduce((total: number, v: { id: string }) => total + (soldByVariant.get(v.id) ?? 0), 0),
    };
  });
}

export interface PublicVoucher {
  code: string;
  discount_type: "percent" | "nominal";
  discount_value: number;
  min_purchase_idr: number;
  max_discount_idr: number | null;
}

export async function listActiveVouchers(tenantId: string): Promise<PublicVoucher[]> {
  const now = new Date().toISOString();
  const result = await fetchFromPostgrest<PublicVoucher[]>(
    `/voucher?select=code,discount_type,discount_value,min_purchase_idr,max_discount_idr&tenant_id=eq.${tenantId}&starts_at=lte.${now}&ends_at=gte.${now}&usage_count=lt.usage_limit&order=created_at.desc`,
  );
  return result;
}

export async function getProductBySlug(
  tenantId: string,
  slug: string,
): Promise<PublicProduct | null> {
  const products = await listPublishedProducts(tenantId);
  return products.find((p) => p.slug === slug) ?? null;
}

export type AffiliateMarketplace = "shopee" | "tokopedia" | "lazada" | "tiktok" | "other";

export interface AffiliateLink {
  id: string;
  product_id: string;
  marketplace: AffiliateMarketplace;
  label: string;
  url: string;
  icon: string;
  order_index: number;
}

function normalizeAffiliateRows(rows: Array<Partial<AffiliateLink>>): AffiliateLink[] {
  const allowed: AffiliateMarketplace[] = ["shopee", "tokopedia", "lazada", "tiktok", "other"];
  return rows
    .filter((r): r is AffiliateLink => Boolean(r.id && r.product_id && r.url))
    .map((r) => ({
      id: r.id,
      product_id: r.product_id,
      marketplace: allowed.includes(r.marketplace as AffiliateMarketplace)
        ? (r.marketplace as AffiliateMarketplace)
        : "other",
      label: r.label ?? "",
      url: r.url,
      icon: r.icon ?? "",
      order_index: r.order_index ?? 0,
    }))
    .sort((a, b) => a.order_index - b.order_index);
}

export async function listAffiliateLinksForProduct(productId: string): Promise<AffiliateLink[]> {
  const result = await fetchFromPostgrest<Array<Partial<AffiliateLink>>>(
    `/affiliate_link?select=id,product_id,marketplace,label,url,icon,order_index&product_id=eq.${productId}&order=order_index.asc`,
  );
  return normalizeAffiliateRows(result);
}

export async function listAffiliateLinksForProducts(
  productIds: string[],
): Promise<Map<string, AffiliateLink[]>> {
  const result = new Map<string, AffiliateLink[]>();
  if (!productIds.length) return result;
  const rows = await fetchFromPostgrest<Array<Partial<AffiliateLink>>>(
    `/affiliate_link?select=id,product_id,marketplace,label,url,icon,order_index&product_id=in.(${productIds.map((id) => `"${id}"`).join(",")})&order=order_index.asc`,
  );
  const links = normalizeAffiliateRows(rows);
  for (const link of links) {
    const list = result.get(link.product_id) ?? [];
    list.push(link);
    result.set(link.product_id, list);
  }
  return result;
}

export type ProductSectionType = "hero" | "text" | "image" | "cta" | "features" | "faq" | "video";

export interface FeaturesConfig {
  items: Array<{ title: string; description?: string; icon?: string }>;
}
export interface FaqConfig {
  items: Array<{ question: string; answer: string }>;
}

export interface ProductSection {
  id: string;
  section_type: ProductSectionType;
  heading: string;
  body: string;
  media_url: string | null;
  cta_label: string;
  cta_url: string;
  config_json: Record<string, unknown>;
  order_index: number;
}

export async function listProductSections(
  tenantId: string,
  productId: string,
): Promise<ProductSection[]> {
  const result = await fetchFromPostgrest<Array<{
    id: string;
    section_type: ProductSectionType;
    heading: string | null;
    body: string | null;
    media_url: string | null;
    cta_label: string | null;
    cta_url: string | null;
    config_json: Record<string, unknown> | null;
    order_index: number;
  }>>(
    `/product_section?select=id,section_type,heading,body,media_url,cta_label,cta_url,config_json,order_index&tenant_id=eq.${tenantId}&product_id=eq.${productId}&order=order_index.asc`,
  );
  return result.map((r) => ({
    id: r.id,
    section_type: r.section_type,
    heading: r.heading ?? "",
    body: r.body ?? "",
    media_url: normalizePublicUrl(r.media_url),
    cta_label: r.cta_label ?? "",
    cta_url: r.cta_url ?? "",
    config_json: r.config_json ?? {},
    order_index: r.order_index,
  }));
}

// Simple query helper for health checks and simple lookups.
// Supports SELECT * FROM table WHERE col = eq.value patterns only.
export async function query<T = any>(
  sql: string,
  params: readonly unknown[] = [],
): Promise<{ rows: T[] }> {
  // Extract table name from simple SELECT queries
  const match = sql.match(/FROM\s+(\w+)/i);
  if (!match) throw new Error(`Unsupported query: ${sql}`);
  const table = match[1];

  // Build PostgREST filter from params (simple eq matching)
  // params are typically [tenantId, ...] for WHERE tenant_id = $1
  let path = `/${table}?select=*`;
  if (params.length > 0) {
    // Assume first param is tenant_id for multi-tenant queries
    path += `&tenant_id=eq.${encodeURIComponent(String(params[0]))}`;
    if (params.length > 1) {
      path += `&id=in.(${params.slice(1).map((p) => `"${p}"`).join(",")})`;
    }
  }

  const rows = await fetchFromPostgrest<any[]>(path);
  return { rows };
}
