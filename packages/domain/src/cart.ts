// Operasi cart pure: subtotal, merge.
// Lihat Requirement 8 dan Properties 7, 17.

export const MAX_CART_LINE_ITEMS = 50;
export const MAX_VARIANT_QUANTITY = 99;

export interface CartItem {
  /** SKU bersifat unik per tenant; di sini cukup string apa pun. */
  sku: string;
  quantity: number;
  unitPriceIdr: number;
}

/**
 * Hitung subtotal cart sebagai total dari unit_price * quantity.
 * Item yang ditandai unavailable (mis. unpublished/out-of-stock) harus sudah
 * di-filter sebelum dipanggil — lihat Req 8.5.
 */
export function cartSubtotal(items: readonly CartItem[]): number {
  let total = 0;
  for (const it of items) {
    if (!Number.isFinite(it.quantity) || it.quantity <= 0) continue;
    if (!Number.isFinite(it.unitPriceIdr) || it.unitPriceIdr < 0) continue;
    total += Math.floor(it.unitPriceIdr) * Math.floor(it.quantity);
  }
  return total;
}

/**
 * Gabungkan dua cart berdasarkan SKU.
 * - Untuk SKU yang sama di kedua cart: kuantitas dijumlahkan, capped di
 *   MAX_VARIANT_QUANTITY.
 * - Total baris item dipotong hingga MAX_CART_LINE_ITEMS (item dari cart
 *   pertama diutamakan).
 *
 * Property 17 memvalidasi properti ini.
 */
export function mergeCart(
  primary: readonly CartItem[],
  secondary: readonly CartItem[],
): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const it of primary) {
    if (!map.has(it.sku)) map.set(it.sku, { ...it });
  }
  for (const it of secondary) {
    const existing = map.get(it.sku);
    if (existing !== undefined) {
      const qty = Math.min(existing.quantity + it.quantity, MAX_VARIANT_QUANTITY);
      map.set(it.sku, { ...existing, quantity: qty });
    } else {
      map.set(it.sku, { ...it });
    }
  }
  // Truncate ke MAX_CART_LINE_ITEMS dengan urutan stabil (primary dulu).
  const out = Array.from(map.values()).slice(0, MAX_CART_LINE_ITEMS);
  return out;
}
