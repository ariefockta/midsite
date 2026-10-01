"use server";

import { revalidatePath } from "next/cache";
import { addItem, readCart, removeItem, setQuantity, writeCart } from "@/lib/cart-store";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:3001";

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

export async function addToCartAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const variantId = String(formData.get("variant_id") ?? "");
  const quantity = Number(formData.get("quantity") ?? "1");

  if (!tenantId || !variantId) return;

  const response = await fetch(
    `${POSTGREST_URL}/variant?tenant_id=eq.${encodeURIComponent(tenantId)}` +
      `&id=eq.${encodeURIComponent(variantId)}` +
      "&select=id,sku,title,price_idr,image_url,product!variant_product_id_fkey(title,slug,status,product_image!product_image_product_id_fkey(public_url,order_index))&limit=1",
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return;
  const variant = (await response.json())[0] as {
    id: string;
    sku: string;
    title: string;
    price_idr: number;
    image_url: string | null;
    product: {
      title: string;
      slug: string;
      status: string;
      product_image?: Array<{ public_url: string; order_index: number }>;
    } | null;
  } | undefined;
  if (!variant || variant.product?.status !== "published") return;
  const productImage = (variant.product.product_image ?? [])
    .sort((a, b) => a.order_index - b.order_index)[0]?.public_url;

  const cart = await readCart(tenantId);
  addItem(cart, {
    variantId: variant.id,
    productSlug: variant.product.slug,
    productTitle: variant.product.title,
    variantTitle: variant.title,
    sku: variant.sku,
    imageUrl: normalizePublicUrl(variant.image_url) ?? normalizePublicUrl(productImage),
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    unitPriceIdr: variant.price_idr,
  });
  await writeCart(cart);
  revalidatePath("/", "layout");
}

export async function updateCartQtyAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const variantId = String(formData.get("variant_id") ?? "");
  const quantity = Number(formData.get("quantity") ?? "0");
  if (!tenantId || !variantId) return;
  const cart = await readCart(tenantId);
  setQuantity(cart, variantId, Number.isFinite(quantity) ? quantity : 0);
  await writeCart(cart);
  revalidatePath("/cart");
}

export async function removeFromCartAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const variantId = String(formData.get("variant_id") ?? "");
  if (!tenantId || !variantId) return;
  const cart = await readCart(tenantId);
  removeItem(cart, variantId);
  await writeCart(cart);
  revalidatePath("/cart");
}
