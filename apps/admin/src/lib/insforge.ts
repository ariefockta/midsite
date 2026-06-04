// Insforge client untuk admin dashboard. Tahap MVP: pakai PostgREST untuk read
// dan service-side fetch untuk write. Auth user-side menyusul setelah Insforge
// Auth di-wire pada bagian login.

import "server-only";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export interface AdminProduct {
  id: string;
  tenant_id: string;
  slug: string;
  title: string;
  description: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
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

export async function adminListProducts(tenantId: string): Promise<AdminProduct[]> {
  const res = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=*&order=created_at.desc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as AdminProduct[];
}

export async function adminListTenants(): Promise<
  Array<{ id: string; subdomain: string; name: string }>
> {
  const res = await fetch(
    `${POSTGREST_URL}/tenant?select=id,subdomain,name&order=created_at.desc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as Array<{ id: string; subdomain: string; name: string }>;
}

export interface CreateProductInput {
  tenantId: string;
  slug: string;
  title: string;
  description: string;
  price_idr: number;
  sku: string;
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
