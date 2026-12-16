// Admin database access via Supabase client (replaces insforge.ts).
// Server-only — uses service role key for full access.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getActiveTenant, getSessionUser } from "@/lib/session";
import { listUserTenants } from "@/lib/tenant-access";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diatur",
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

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

export async function adminListProducts(
  tenantId: string,
): Promise<AdminProductWithRelations[]> {
  const { data, error } = await supabase
    .from("product")
    .select(
      "*, category(name, slug), product_image(public_url), variant(sku)",
    )
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false });

  if (error) return [];
  return (data ?? []) as AdminProductWithRelations[];
}

export async function adminListCategories(
  tenantId: string,
): Promise<AdminCategory[]> {
  const { data, error } = await supabase
    .from("category")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("name", { ascending: true });

  if (error) return [];
  return (data ?? []) as AdminCategory[];
}

export async function adminCreateCategory(input: {
  tenantId: string;
  slug: string;
  name: string;
}): Promise<AdminCategory> {
  const { data, error } = await supabase
    .from("category")
    .insert([
      {
        tenant_id: input.tenantId,
        slug: input.slug,
        name: input.name,
      },
    ])
    .select()
    .single();

  if (error || !data) {
    throw new Error(
      `Gagal membuat kategori: ${error?.message ?? "unknown"}`,
    );
  }
  return data as AdminCategory;
}

export async function adminDeleteCategory(categoryId: string): Promise<void> {
  const { error } = await supabase
    .from("category")
    .delete()
    .eq("id", categoryId);

  if (error) {
    throw new Error(
      `Gagal menghapus kategori: ${error.message}`,
    );
  }
}

export async function adminListTenants(): Promise<
  Array<{ id: string; subdomain: string; name: string }>
> {
  const user = await getSessionUser();
  if (!user) return [];
  const activeTenantId = await getActiveTenant();
  return listUserTenants(user.id, activeTenantId);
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
  const { data: product, error: productError } = await supabase
    .from("product")
    .insert([
      {
        tenant_id: input.tenantId,
        category_id: input.categoryId || null,
        slug: input.slug,
        title: input.title,
        description: input.description,
        status: input.publish ? "published" : "draft",
        published_at: input.publish
          ? new Date().toISOString()
          : null,
      },
    ])
    .select()
    .single();

  if (productError || !product) {
    throw new Error(
      `Gagal membuat product: ${productError?.message ?? "unknown"}`,
    );
  }

  const { data: variant, error: variantError } = await supabase
    .from("variant")
    .insert([
      {
        tenant_id: input.tenantId,
        product_id: product.id,
        sku: input.sku,
        title: "Default",
        price_idr: input.price_idr,
        weight_gram: input.weight_gram,
        length_cm: input.length_cm,
        width_cm: input.width_cm,
        height_cm: input.height_cm,
      },
    ])
    .select()
    .single();

  if (variantError || !variant) {
    throw new Error(
      `Gagal membuat variant: ${variantError?.message ?? "unknown"}`,
    );
  }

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

export async function adminAttachProductImage(
  input: AttachImageInput,
): Promise<AdminProductImage> {
  const { data, error } = await supabase
    .from("product_image")
    .insert([
      {
        tenant_id: input.tenantId,
        product_id: input.productId,
        bucket: input.bucket,
        object_path: input.objectPath,
        public_url: input.publicUrl,
        alt_text: input.altText ?? "",
        order_index: input.orderIndex ?? 0,
      },
    ])
    .select()
    .single();

  if (error || !data) {
    throw new Error(
      `Gagal menyimpan gambar: ${error?.message ?? "unknown"}`,
    );
  }
  return data as AdminProductImage;
}

export type StoreType = "ecommerce" | "affiliate" | "dropship";

export async function adminGetTenantStoreType(
  tenantId: string,
): Promise<StoreType> {
  const { data, error } = await supabase
    .from("tenant")
    .select("store_type")
    .eq("id", tenantId)
    .limit(1)
    .maybeSingle();

  if (error || !data) return "ecommerce";
  const st = data.store_type;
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

export async function adminListAffiliateLinks(
  productId: string,
): Promise<AdminAffiliateLink[]> {
  const { data, error } = await supabase
    .from("affiliate_link")
    .select("*")
    .eq("product_id", productId)
    .order("order_index", { ascending: true });

  if (error) return [];
  return (data ?? []) as AdminAffiliateLink[];
}
