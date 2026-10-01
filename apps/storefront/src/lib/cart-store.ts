// Cart store sederhana berbasis cookie untuk MVP. Cookie httpOnly tidak
// dipakai supaya server actions yang sama dapat membaca/tulis dari Next.js.
// Tahap berikutnya: simpan cart di Insforge (tabel `cart` + `cart_item`)
// dengan anonymous_token (Req 8).

import "server-only";
import { cookies } from "next/headers";
import { MAX_CART_LINE_ITEMS, MAX_VARIANT_QUANTITY } from "@midsite/domain";

export interface StoredCartItem {
  variantId: string;
  productSlug: string;
  productTitle: string;
  variantTitle: string;
  sku: string;
  imageUrl?: string | null;
  quantity: number;
  unitPriceIdr: number;
}

export interface StoredCart {
  tenantId: string;
  items: StoredCartItem[];
}

const COOKIE_NAME = "midsite_cart";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 14; // 14 hari (Req 8.6)

export async function readCart(tenantId: string): Promise<StoredCart> {
  const store = await cookies();
  const raw = store.get(cookieKey(tenantId))?.value;
  if (!raw) return { tenantId, items: [] };
  try {
    const parsed = JSON.parse(raw) as StoredCart;
    if (parsed.tenantId !== tenantId) return { tenantId, items: [] };
    return parsed;
  } catch {
    return { tenantId, items: [] };
  }
}

export async function writeCart(cart: StoredCart): Promise<void> {
  const store = await cookies();
  store.set(cookieKey(cart.tenantId), JSON.stringify(cart), {
    path: "/",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearCart(tenantId: string): Promise<void> {
  const store = await cookies();
  store.delete(cookieKey(tenantId));
}

function cookieKey(tenantId: string): string {
  // Cookie per-tenant supaya tidak bocor saat pengguna pindah subdomain.
  return `${COOKIE_NAME}_${tenantId.replaceAll("-", "")}`;
}

export function addItem(cart: StoredCart, item: StoredCartItem): StoredCart {
  const existing = cart.items.find((i) => i.variantId === item.variantId);
  if (existing) {
    existing.quantity = Math.min(
      existing.quantity + item.quantity,
      MAX_VARIANT_QUANTITY,
    );
    return cart;
  }
  if (cart.items.length >= MAX_CART_LINE_ITEMS) return cart;
  cart.items.push({
    ...item,
    quantity: Math.min(item.quantity, MAX_VARIANT_QUANTITY),
  });
  return cart;
}

export function setQuantity(
  cart: StoredCart,
  variantId: string,
  quantity: number,
): StoredCart {
  const item = cart.items.find((i) => i.variantId === variantId);
  if (!item) return cart;
  const q = Math.max(0, Math.min(quantity, MAX_VARIANT_QUANTITY));
  if (q === 0) {
    cart.items = cart.items.filter((i) => i.variantId !== variantId);
  } else {
    item.quantity = q;
  }
  return cart;
}

export function removeItem(cart: StoredCart, variantId: string): StoredCart {
  cart.items = cart.items.filter((i) => i.variantId !== variantId);
  return cart;
}

export function cartCount(cart: StoredCart): number {
  return cart.items.reduce((acc, i) => acc + i.quantity, 0);
}
