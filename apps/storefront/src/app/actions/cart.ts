"use server";

import { revalidatePath } from "next/cache";
import { addItem, readCart, removeItem, setQuantity, writeCart } from "@/lib/cart-store";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function addToCartAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const variantId = String(formData.get("variant_id") ?? "");
  const quantity = Number(formData.get("quantity") ?? "1");

  if (!tenantId || !variantId) return;

  const response = await fetch(
    `${POSTGREST_URL}/variant?tenant_id=eq.${encodeURIComponent(tenantId)}` +
      `&id=eq.${encodeURIComponent(variantId)}` +
      "&select=id,sku,title,price_idr,product!variant_product_id_fkey(title,slug,status)&limit=1",
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return;
  const variant = (await response.json())[0] as {
    id: string;
    sku: string;
    title: string;
    price_idr: number;
    product: { title: string; slug: string; status: string } | null;
  } | undefined;
  if (!variant || variant.product?.status !== "published") return;

  const cart = await readCart(tenantId);
  addItem(cart, {
    variantId: variant.id,
    productSlug: variant.product.slug,
    productTitle: variant.product.title,
    variantTitle: variant.title,
    sku: variant.sku,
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
