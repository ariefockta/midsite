// Insforge client untuk admin dashboard. Tahap MVP: pakai PostgREST untuk read
// dan service-side fetch untuk write. Auth user-side menyusul setelah Insforge
// Auth di-wire pada bagian login.

import "server-only";
import { getActiveTenant, getSessionUser } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export interface AdminProduct {
  id: string;
  tenant_id: string;
  category_id: string | null;
  slug: string;
  title: string;
  description: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
}

export interface AdminProductWithRelations extends AdminProduct {
  category?: { name: string; slug: string } | null;
  product_image?: { public_url: string }[];
  variant?: { sku: string }[];
}

export interface AdminCategory {
  id: string;
  tenant_id: string;
  slug: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface AdminVariant {
  id: string;
  tenant_id: string;
  product_id: string;
  sku: string;
  title: string;
  price_idr: number;
}

export interface AdminProductImage {
  id: string;
  product_id: string;
  bucket: string;
  object_path: string;
  public_url: string;
  alt_text: string;
  order_index: number;
}

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function adminListProducts(tenantId: string): Promise<AdminProductWithRelations[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=*,category(name,slug),product_image!product_image_product_id_fkey(public_url),variant!variant_product_id_fkey(sku)&order=created_at.desc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminProductWithRelations[];
}

export async function adminListCategories(tenantId: string): Promise<AdminCategory[]> {
  const res = await fetch(
    `${POSTGREST_URL}/category?tenant_id=eq.${encodeURIComponent(tenantId)}&select=*&order=name.asc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminCategory[];
}

export async function adminCreateCategory(input: {
  tenantId: string;
  slug: string;
  name: string;
}): Promise<AdminCategory> {
  const res = await fetch(`${POSTGREST_URL}/category`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: input.tenantId,
      slug: input.slug,
      name: input.name,
    }),
  });
  if (!res.ok) {
    throw new Error(`Gagal membuat kategori: ${res.status} ${await res.text()}`);
  }
  const [row] = (await res.json()) as AdminCategory[];
  if (!row) throw new Error("Kategori tidak terbentuk");
  return row;
}

export async function adminDeleteCategory(categoryId: string): Promise<void> {
  const res = await fetch(`${POSTGREST_URL}/category?id=eq.${encodeURIComponent(categoryId)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Gagal menghapus kategori: ${res.status} ${await res.text()}`);
  }
}

export async function adminListTenants(): Promise<
  Array<{ id: string; subdomain: string; name: string }>
> {
  const user = await getSessionUser();
  if (!user) return [];
  const membershipRes = await fetch(
    `${POSTGREST_URL}/user_membership?user_id=eq.${encodeURIComponent(user.id)}&status=eq.active&select=tenant_id`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!membershipRes.ok) return [];
  const tenantIds = ((await membershipRes.json()) as Array<{ tenant_id: string }>).map((row) => row.tenant_id);
  if (tenantIds.length === 0) return [];
  const res = await fetch(
    `${POSTGREST_URL}/tenant?id=in.(${tenantIds.join(",")})&status=eq.active&select=id,subdomain,name&order=created_at.desc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  const tenants = (await res.json()) as Array<{ id: string; subdomain: string; name: string }>;
  const activeTenantId = await getActiveTenant();
  if (!activeTenantId) return tenants;
  return tenants.sort((a, b) => Number(b.id === activeTenantId) - Number(a.id === activeTenantId));
}

export interface CreateProductInput {
  tenantId: string;
  categoryId?: string | null;
  slug: string;
  title: string;
  description: string;
  price_idr: number;
  sku: string;
  weight_gram: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  publish: boolean;
}

export interface CreateProductResult {
  productId: string;
  variantId: string;
}

export async function adminCreateProduct(
  input: CreateProductInput,
): Promise<CreateProductResult> {
  const productRes = await fetch(`${POSTGREST_URL}/product`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: input.tenantId,
      category_id: input.categoryId || null,
      slug: input.slug,
      title: input.title,
      description: input.description,
      status: input.publish ? "published" : "draft",
      published_at: input.publish ? new Date().toISOString() : null,
    }),
  });
  if (!productRes.ok) {
    throw new Error(`Gagal membuat product: ${productRes.status} ${await productRes.text()}`);
  }
  const [product] = (await productRes.json()) as AdminProduct[];
  if (!product) throw new Error("Product tidak terbentuk");

  const variantRes = await fetch(`${POSTGREST_URL}/variant`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: input.tenantId,
      product_id: product.id,
      sku: input.sku,
      title: "Default",
      price_idr: input.price_idr,
      weight_gram: input.weight_gram,
      length_cm: input.length_cm,
      width_cm: input.width_cm,
      height_cm: input.height_cm,
    }),
  });
  if (!variantRes.ok) {
    throw new Error(`Gagal membuat variant: ${variantRes.status} ${await variantRes.text()}`);
  }
  const [variant] = (await variantRes.json()) as AdminVariant[];
  if (!variant) throw new Error("Variant tidak terbentuk");

  return { productId: product.id, variantId: variant.id };
}

export interface AttachImageInput {
  tenantId: string;
  productId: string;
  bucket: string;
  objectPath: string;
  publicUrl: string;
  altText?: string;
  orderIndex?: number;
}

export async function adminAttachProductImage(input: AttachImageInput): Promise<AdminProductImage> {
  const res = await fetch(`${POSTGREST_URL}/product_image`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: input.tenantId,
      product_id: input.productId,
      bucket: input.bucket,
      object_path: input.objectPath,
      public_url: input.publicUrl,
      alt_text: input.altText ?? "",
      order_index: input.orderIndex ?? 0,
    }),
  });
  if (!res.ok) {
    throw new Error(`Gagal menyimpan gambar: ${res.status} ${await res.text()}`);
  }
  const [row] = (await res.json()) as AdminProductImage[];
  if (!row) throw new Error("Image tidak terbentuk");
  return row;
}

export type StoreType = "ecommerce" | "affiliate" | "dropship";

/** Ambil store_type tenant untuk gating UI editor (default 'ecommerce'). */
export async function adminGetTenantStoreType(tenantId: string): Promise<StoreType> {
  const res = await fetch(
    `${POSTGREST_URL}/tenant?id=eq.${encodeURIComponent(tenantId)}&select=store_type&limit=1`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return "ecommerce";
  const rows = (await res.json()) as Array<{ store_type?: string }>;
  const st = rows[0]?.store_type;
  return st === "affiliate" || st === "dropship" ? st : "ecommerce";
}

export type AffiliateMarketplace = "shopee" | "tokopedia" | "lazada" | "tiktok" | "other";

export interface AdminAffiliateLink {
  id: string;
  tenant_id: string;
  product_id: string;
  marketplace: AffiliateMarketplace;
  label: string;
  url: string;
  icon: string;
  order_index: number;
  created_at: string;
}

/** Daftar affiliate_link untuk sebuah product, urut order_index. */
export async function adminListAffiliateLinks(productId: string): Promise<AdminAffiliateLink[]> {
  const res = await fetch(
    `${POSTGREST_URL}/affiliate_link?product_id=eq.${encodeURIComponent(productId)}&select=*&order=order_index.asc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminAffiliateLink[];
}
