// Insforge client untuk storefront. PostgREST langsung untuk read produk
// (RLS storefront_public_read aktif berdasarkan claim storefront_tenant_id).
// Untuk MVP slice tipis, kami pakai fetch sederhana — tidak perlu SDK penuh.

import "server-only";
import { serviceHeaders } from "@/lib/postgrest-service";

const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";
const INSFORGE_ANON_KEY = process.env.INSFORGE_ANON_KEY ?? "";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:3001";

export interface TenantInfo {
  id: string;
  subdomain: string;
  name: string;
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
  const url = `${POSTGREST_URL}/tenant?subdomain=eq.${encodeURIComponent(subdomain)}&select=id,subdomain,name&limit=1`;
  const res = await fetch(url, {
    headers: {
      // Anon key kalau ada; di dev tanpa key, PostgREST tetap melayani anon role.
      ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}),
    },
    next: { revalidate: 60, tags: [`tenant:${subdomain}`] },
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as TenantInfo[];
  return rows[0] ?? null;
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
  if (!domainRes.ok) return null;
  const domains = (await domainRes.json()) as Array<{ tenant_id: string }>;
  const tenantId = domains[0]?.tenant_id;
  if (!tenantId) return null;
  const tenantRes = await fetch(
    `${POSTGREST_URL}/tenant?id=eq.${tenantId}&select=id,subdomain,name&limit=1`,
    { headers: { ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}) }, cache: "no-store" },
  );
  if (!tenantRes.ok) return null;
  const tenants = (await tenantRes.json()) as TenantInfo[];
  return tenants[0] ?? null;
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
  if (!res.ok) return [];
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
    if (!salesRes.ok || !ordersRes.ok) return products;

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
  } catch {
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
  if (!res.ok) return [];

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

export { INSFORGE_URL };
