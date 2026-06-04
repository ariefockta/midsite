// PBT untuk cart subtotal & merge (Property 7 untuk subtotal, Property 17 untuk merge).
import { describe, expect, test } from "vitest";
import * as fc from "fast-check";
import {
  cartSubtotal,
  mergeCart,
  MAX_CART_LINE_ITEMS,
  MAX_VARIANT_QUANTITY,
  type CartItem,
} from "../src/cart";

const arbItem: fc.Arbitrary<CartItem> = fc.record({
  sku: fc.string({ minLength: 1, maxLength: 32 }),
  quantity: fc.integer({ min: 1, max: 99 }),
  unitPriceIdr: fc.integer({ min: 1, max: 5_000_000 }),
});

const arbCart = fc.array(arbItem, { maxLength: 30 });

describe("cartSubtotal (Property 7 — Cart portion)", () => {
  test("PROP-7: subtotal = sum(unit_price * qty) for all items", () => {
    fc.assert(
      fc.property(arbCart, (items) => {
        const expected = items.reduce(
          (acc, it) => acc + it.unitPriceIdr * it.quantity,
          0,
        );
        expect(cartSubtotal(items)).toBe(expected);
      }),
      { numRuns: 300 },
    );
  });

  test("PROP-7: empty cart subtotal is zero", () => {
    expect(cartSubtotal([])).toBe(0);
  });

  test("PROP-7: subtotal always >= 0", () => {
    fc.assert(
      fc.property(arbCart, (items) => {
        expect(cartSubtotal(items)).toBeGreaterThanOrEqual(0);
      }),
      { numRuns: 200 },
    );
  });
});

describe("mergeCart (Property 17)", () => {
  test("PROP-17: merged cart has at most MAX_CART_LINE_ITEMS lines", () => {
    fc.assert(
      fc.property(arbCart, arbCart, (a, b) => {
        const merged = mergeCart(a, b);
        expect(merged.length).toBeLessThanOrEqual(MAX_CART_LINE_ITEMS);
      }),
      { numRuns: 200 },
    );
  });

  test("PROP-17: same SKU in both → quantity summed (capped at MAX_VARIANT_QUANTITY)", () => {
    const a: CartItem[] = [{ sku: "X", quantity: 5, unitPriceIdr: 1000 }];
    const b: CartItem[] = [{ sku: "X", quantity: 3, unitPriceIdr: 1000 }];
    const merged = mergeCart(a, b);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.quantity).toBe(8);
  });

  test("PROP-17: quantity capped at MAX_VARIANT_QUANTITY when sum exceeds", () => {
    const a: CartItem[] = [{ sku: "X", quantity: 80, unitPriceIdr: 1 }];
    const b: CartItem[] = [{ sku: "X", quantity: 50, unitPriceIdr: 1 }];
    const merged = mergeCart(a, b);
    expect(merged[0]?.quantity).toBe(MAX_VARIANT_QUANTITY);
  });

  test("PROP-17: SKU only in one cart appears in merge", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), { minLength: 4, maxLength: 8 }),
        (skus) => {
          const half = Math.floor(skus.length / 2);
          const skusA = skus.slice(0, half);
          const skusB = skus.slice(half);
          const a: CartItem[] = skusA.map((sku) => ({ sku, quantity: 1, unitPriceIdr: 100 }));
          const b: CartItem[] = skusB.map((sku) => ({ sku, quantity: 1, unitPriceIdr: 100 }));
          const merged = mergeCart(a, b);
          const mergedSkus = new Set(merged.map((i) => i.sku));
          for (const s of skus) expect(mergedSkus.has(s)).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});
