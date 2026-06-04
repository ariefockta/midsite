"use server";

import { revalidatePath } from "next/cache";
import { addItem, readCart, removeItem, setQuantity, writeCart } from "@/lib/cart-store";

export async function addToCartAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const variantId = String(formData.get("variant_id") ?? "");
  const productSlug = String(formData.get("product_slug") ?? "");
  const productTitle = String(formData.get("product_title") ?? "");
  const variantTitle = String(formData.get("variant_title") ?? "");
  const sku = String(formData.get("sku") ?? "");
  const unitPriceIdr = Number(formData.get("unit_price_idr") ?? "0");
  const quantity = Number(formData.get("quantity") ?? "1");

  if (!tenantId || !variantId) return;

  const cart = await readCart(tenantId);
  addItem(cart, {
    variantId,
    productSlug,
    productTitle,
    variantTitle,
    sku,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    unitPriceIdr: Number.isFinite(unitPriceIdr) ? unitPriceIdr : 0,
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
