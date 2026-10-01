// Insforge client untuk storefront. PostgREST langsung untuk read produk
// (RLS storefront_public_read aktif berdasarkan claim storefront_tenant_id).
// Untuk MVP slice tipis, kami pakai fetch sederhana — tidak perlu SDK penuh.

import "server-only";
import { serviceHeaders } from "@/lib/postgrest-service";

const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";
const INSFORGE_ANON_KEY = process.env.INSFORGE_ANON_KEY ?? "";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:3001";

export type StoreType = "ecommerce" | "affiliate" | "dropship";

export interface TenantInfo {
  id: string;
  subdomain: string;
  name: string;
  store_type: StoreType;
}

/**
 * Resolve tenant dari host. Untuk MVP, kami parse subdomain dari host
 * (mis. demo.localhost:3000 -> "demo").
 */
export function parseSubdomainFromHost(host: string | null): string | null {
  if (!host) return null;
  // Buang port
  const noPort = host.split(":")[0] ?? host;
  // localhost or single-segment host: tidak ada subdomain
  const parts = noPort.split(".");
  // demo.localhost -> ["demo", "localhost"] -> ambil "demo"
  // demo.midsite.id -> ["demo", "midsite", "id"] -> ambil "demo"
  if (parts.length < 2) return null;
  const sub = parts[0];
  if (!sub || sub === "www") return null;
  return sub.toLowerCase();
}

/**
 * Lookup tenant by subdomain via PostgREST (anon role).
 * Catatan: untuk MVP, kami ekspos endpoint baca minimal lewat policy
 * `tenant_self_read`-style yang akan ditambahkan terpisah, atau lewat
 * Insforge Function `domain-resolve`. Sementara, kami baca direkt sebagai
 * service-side (bukan dari browser).
 */
export async function fetchTenantBySubdomain(subdomain: string): Promise<TenantInfo | null> {
  const url = `${POSTGREST_URL}/tenant?subdomain=eq.${encodeURIComponent(subdomain)}&select=id,subdomain,name,store_type&limit=1`;
  const res = await fetch(url, {
    headers: {
      // Anon key kalau ada; di dev tanpa key, PostgREST tetap melayani anon role.
      ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}),
    },
    next: { revalidate: 60, tags: [`tenant:${subdomain}`] },
  });
  if (!res.ok) {
    console.error(`[insforge] fetchTenantBySubdomain failed: HTTP ${res.status} ${await res.text()}`);
    return null;
  }
  const rows = (await res.json()) as Array<Partial<TenantInfo>>;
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

export interface PublicProduct {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: { name: string; slug: string } | null;
  size_guide_enabled: boolean;
  size_guide_json: Array<{ label: string; measurements: Array<{ size: string; value: string }> }>;
  variants: Array<{ id: string; sku: string; title: string; price_idr: number; compare_at_price: number | null; image_url: string | null; weight_gram: number; length_cm: number; width_cm: number; height_cm: number }>;
  ratingAverage: number;
  ratingCount: number;
  soldCount: number;
}

export async function fetchTenantByCustomHost(host: string): Promise<TenantInfo | null> {
  const cleanHost = host.split(":")[0]?.toLowerCase() ?? "";
  if (!cleanHost) return null;
  const domainRes = await fetch(
    `${POSTGREST_URL}/custom_domain?host=eq.${encodeURIComponent(cleanHost)}&status=eq.active&select=tenant_id&limit=1`,
    { headers: { ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}) }, cache: "no-store" },
  );
  if (!domainRes.ok) {
    console.error(`[insforge] fetchTenantByCustomHost custom_domain lookup failed: HTTP ${domainRes.status} ${await domainRes.text()}`);
    return null;
  }
  const domains = (await domainRes.json()) as Array<{ tenant_id: string }>;
  const tenantId = domains[0]?.tenant_id;
  if (!tenantId) return null;
  const tenantRes = await fetch(
    `${POSTGREST_URL}/tenant?id=eq.${tenantId}&select=id,subdomain,name,store_type&limit=1`,
    { headers: { ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}) }, cache: "no-store" },
  );
  if (!tenantRes.ok) {
    console.error(`[insforge] fetchTenantByCustomHost tenant lookup failed: HTTP ${tenantRes.status} ${await tenantRes.text()}`);
    return null;
  }
  const tenants = (await tenantRes.json()) as Array<Partial<TenantInfo>>;
  return normalizeTenant(tenants[0]);
}

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

export interface PublicVoucher {
  code: string;
  discount_type: "percent" | "nominal";
  discount_value: number;
  min_purchase_idr: number;
  max_discount_idr: number | null;
}

/**
 * Untuk MVP slice tipis, kami SELECT product + variant langsung dari
 * PostgREST. Storefront RLS perlu claim `storefront_tenant_id` yang akan
 * diisi oleh middleware Next.js (lihat src/middleware.ts).
 *
 * Sementara di MVP, baca via service-side dengan filter eksplisit
 * tenant_id agar tidak bergantung pada konfigurasi RLS yang masih dibangun.
 */
export async function listPublishedProducts(tenantId: string): Promise<PublicProduct[]> {
  const url = `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&status=eq.published&select=id,slug,title,description,size_guide_enabled,size_guide_json,category(name,slug),product_image!product_image_product_id_fkey(public_url,order_index),variant!variant_product_id_fkey(id,sku,title,price_idr,compare_at_price,image_url,weight_gram,length_cm,width_cm,height_cm)&order=published_at.desc`;
  const res = await fetch(url, {
    headers: {
      ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error(`[insforge] listPublishedProducts product query failed: HTTP ${res.status} ${await res.text()}`);
    return [];
  }
  const rows = (await res.json()) as Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    product_image?: Array<{ public_url: string; order_index: number }>;
    category?: { name: string; slug: string } | null;
    size_guide_enabled: boolean;
    size_guide_json: Array<{ label: string; measurements: Array<{ size: string; value: string }> }>;
    variant?: Array<{ id: string; sku: string; title: string; price_idr: number; compare_at_price: number | null; image_url: string | null; weight_gram: number; length_cm: number; width_cm: number; height_cm: number }>;
  }>;
  const products = rows.map((r) => {
    const variants = (r.variant ?? []).map((variant) => ({
      ...variant,
      image_url: normalizePublicUrl(variant.image_url),
    }));
    const visibleVariants =
      variants.length > 1
        ? variants.filter((variant) => variant.title.toLowerCase() !== "default")
        : variants;
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description ?? "",
      imageUrl: normalizePublicUrl((r.product_image ?? []).sort((a, b) => a.order_index - b.order_index)[0]?.public_url),
      category: r.category ?? null,
      size_guide_enabled: r.size_guide_enabled ?? false,
      size_guide_json: r.size_guide_json ?? [],
      variants: visibleVariants,
      ratingAverage: 0,
      ratingCount: 0,
      soldCount: 0,
    };
  });

  try {
    const [salesRes, ordersRes, reviewsRes] = await Promise.all([
      fetch(
        `${POSTGREST_URL}/order_item?tenant_id=eq.${encodeURIComponent(tenantId)}&select=order_id,variant_id,quantity`,
        {
          headers: serviceHeaders(),
          cache: "no-store",
        },
      ),
      fetch(
        `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&status=in.(paid,packed,shipped,delivered)&select=id`,
        {
          headers: serviceHeaders(),
          cache: "no-store",
        },
      ),
      fetch(
        `${POSTGREST_URL}/product_review?tenant_id=eq.${encodeURIComponent(tenantId)}&status=eq.published&select=product_id,rating`,
        {
          headers: {
            ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}),
          },
          cache: "no-store",
        },
      ),
    ]);
    if (!salesRes.ok || !ordersRes.ok) {
      console.error(
        `[insforge] listPublishedProducts enrichment query failed: order_item HTTP ${salesRes.status}, order HTTP ${ordersRes.status} — returning products without sales enrichment`,
      );
      return products;
    }

    const salesRows = (await salesRes.json()) as Array<{
      order_id: string;
      variant_id: string | null;
      quantity: number;
    }>;
    const completedOrders = new Set(
      ((await ordersRes.json()) as Array<{ id: string }>).map((order) => order.id),
    );
    const soldByVariant = new Map<string, number>();
    for (const item of salesRows) {
      if (!item.variant_id || !completedOrders.has(item.order_id)) continue;
      soldByVariant.set(item.variant_id, (soldByVariant.get(item.variant_id) ?? 0) + item.quantity);
    }
    const reviewStats = new Map<string, { total: number; count: number }>();
    if (reviewsRes.ok) {
      const reviewRows = (await reviewsRes.json()) as Array<{ product_id: string; rating: number }>;
      for (const review of reviewRows) {
        const current = reviewStats.get(review.product_id) ?? { total: 0, count: 0 };
        current.total += review.rating;
        current.count += 1;
        reviewStats.set(review.product_id, current);
      }
    }
    return products.map((product) => ({
      ...product,
      soldCount: product.variants.reduce(
        (total, variant) => total + (soldByVariant.get(variant.id) ?? 0),
        0,
      ),
      ratingAverage: reviewStats.has(product.id)
        ? (reviewStats.get(product.id)!.total / reviewStats.get(product.id)!.count)
        : 0,
      ratingCount: reviewStats.get(product.id)?.count ?? 0,
    }));
  } catch (e) {
    console.error("[insforge] listPublishedProducts enrichment threw — returning products without enrichment:", e);
    return products;
  }
}

export async function listActiveVouchers(tenantId: string): Promise<PublicVoucher[]> {
  const now = new Date().toISOString();
  const url =
    `${POSTGREST_URL}/voucher?tenant_id=eq.${encodeURIComponent(tenantId)}` +
    `&starts_at=lte.${encodeURIComponent(now)}` +
    `&ends_at=gte.${encodeURIComponent(now)}` +
    `&select=code,discount_type,discount_value,min_purchase_idr,max_discount_idr,usage_limit,usage_count` +
    `&order=created_at.desc`;

  const res = await fetch(url, {
    headers: {
      ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}),
    },
    next: { revalidate: 60, tags: [`tenant:${tenantId}:vouchers`] },
  });
  if (!res.ok) {
    console.error(`[insforge] listActiveVouchers failed: HTTP ${res.status} ${await res.text()}`);
    return [];
  }

  const rows = (await res.json()) as Array<
    PublicVoucher & { usage_limit: number; usage_count: number }
  >;

  return rows
    .filter((voucher) => voucher.usage_count < voucher.usage_limit)
    .map(({ usage_limit: _usageLimit, usage_count: _usageCount, ...voucher }) => voucher);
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

/**
 * Ambil semua tombol afiliasi untuk satu product, urut order_index.
 * Dipakai di halaman detail produk afiliasi. Mengikuti pola logging insforge.
 *
 * Catatan RLS: tabel affiliate_link (migrasi 041) hanya punya policy anon
 * ber-claim `storefront_tenant_id`, sedangkan storefront ini tidak menyetel
 * claim itu (produk/varian dibaca lewat policy prod anon di migrasi 013).
 * Untuk konsisten dengan enrichment read lain di file ini (order_item/order),
 * kami baca via serviceHeaders() dengan filter eksplisit product_id — product
 * itu sendiri sudah tervalidasi published sebelum fungsi ini dipanggil.
 */
export async function listAffiliateLinksForProduct(productId: string): Promise<AffiliateLink[]> {
  const url = `${POSTGREST_URL}/affiliate_link?product_id=eq.${encodeURIComponent(productId)}&select=id,product_id,marketplace,label,url,icon,order_index&order=order_index.asc`;
  const res = await fetch(url, {
    headers: serviceHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error(`[insforge] listAffiliateLinksForProduct failed: HTTP ${res.status} ${await res.text()}`);
    return [];
  }
  return normalizeAffiliateRows((await res.json()) as Array<Partial<AffiliateLink>>);
}

/**
 * Ambil tombol afiliasi untuk banyak product sekaligus (mis. grid home).
 * Mengembalikan Map product_id -> AffiliateLink[]. Query kosong -> Map kosong.
 * Baca via serviceHeaders() (lihat catatan RLS di listAffiliateLinksForProduct).
 */
export async function listAffiliateLinksForProducts(
  productIds: string[],
): Promise<Map<string, AffiliateLink[]>> {
  const result = new Map<string, AffiliateLink[]>();
  if (!productIds.length) return result;
  const url = `${POSTGREST_URL}/affiliate_link?product_id=in.(${productIds.map((id) => encodeURIComponent(id)).join(",")})&select=id,product_id,marketplace,label,url,icon,order_index&order=order_index.asc`;
  const res = await fetch(url, {
    headers: serviceHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error(`[insforge] listAffiliateLinksForProducts failed: HTTP ${res.status} ${await res.text()}`);
    return result;
  }
  const links = normalizeAffiliateRows((await res.json()) as Array<Partial<AffiliateLink>>);
  for (const link of links) {
    const list = result.get(link.product_id) ?? [];
    list.push(link);
    result.set(link.product_id, list);
  }
  return result;
}

// ---------------------------------------------------------------------------
// DROPSHIP: product_section rows compose a full landing page per product.
// (migration 041; child of product, ordered by order_index, RLS anon read.)
// ---------------------------------------------------------------------------

export type ProductSectionType = "hero" | "text" | "image" | "cta" | "features" | "faq" | "video";

/** Section-specific structured payloads stored in product_section.config_json. */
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

/**
 * Ambil product_section (blok landing full-page) untuk satu produk dropship,
 * terurut order_index. Mirror pola listPublishedProducts: filter tenant_id
 * eksplisit + log error sebelum fallback return.
 */
export async function listProductSections(
  tenantId: string,
  productId: string,
): Promise<ProductSection[]> {
  const url =
    `${POSTGREST_URL}/product_section?tenant_id=eq.${encodeURIComponent(tenantId)}` +
    `&product_id=eq.${encodeURIComponent(productId)}` +
    `&select=id,section_type,heading,body,media_url,cta_label,cta_url,config_json,order_index` +
    `&order=order_index.asc`;
  const res = await fetch(url, {
    headers: { ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error(`[insforge] listProductSections failed: HTTP ${res.status} ${await res.text()}`);
    return [];
  }
  const rows = (await res.json()) as Array<{
    id: string;
    section_type: ProductSectionType;
    heading: string | null;
    body: string | null;
    media_url: string | null;
    cta_label: string | null;
    cta_url: string | null;
    config_json: Record<string, unknown> | null;
    order_index: number;
  }>;
  return rows.map((r) => ({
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

export { INSFORGE_URL };
