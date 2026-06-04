// Insforge client untuk storefront. PostgREST langsung untuk read produk
// (RLS storefront_public_read aktif berdasarkan claim storefront_tenant_id).
// Untuk MVP slice tipis, kami pakai fetch sederhana — tidak perlu SDK penuh.

import "server-only";

const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";
const INSFORGE_ANON_KEY = process.env.INSFORGE_ANON_KEY ?? "";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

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
  variants: Array<{ id: string; sku: string; title: string; price_idr: number }>;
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
  const url = `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&status=eq.published&select=id,slug,title,description,variant!variant_product_id_fkey(id,sku,title,price_idr)&order=published_at.desc`;
  const res = await fetch(url, {
    headers: {
      ...(INSFORGE_ANON_KEY ? { apikey: INSFORGE_ANON_KEY } : {}),
    },
    next: { revalidate: 60, tags: [`tenant:${tenantId}:products`] },
  });
  if (!res.ok) return [];
  const rows = (await res.json()) as Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    variant?: Array<{ id: string; sku: string; title: string; price_idr: number }>;
  }>;
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description ?? "",
    variants: r.variant ?? [],
  }));
}

export async function getProductBySlug(
  tenantId: string,
  slug: string,
): Promise<PublicProduct | null> {
  const products = await listPublishedProducts(tenantId);
  return products.find((p) => p.slug === slug) ?? null;
}

export { INSFORGE_URL };
