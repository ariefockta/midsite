// Tests for the storefront cart pricing pure functions (money & weight math).
//
// cartSubtotalIdr, cartTotalWeightGram, and toShippingItems are pure (no I/O),
// so they are tested directly. resolveCartItems hits PostgREST via fetch and is
// deferred (see the report) to avoid a flaky network-shaped test.

import { describe, expect, it } from "vitest";
import {
  cartSubtotalIdr,
  cartTotalWeightGram,
  toShippingItems,
  type ResolvedCartItem,
} from "@/lib/cart-pricing";

function item(overrides: Partial<ResolvedCartItem> = {}): ResolvedCartItem {
  return {
    variantId: "v1",
    sku: "SKU-1",
    productTitle: "Product One",
    productSlug: "product-one",
    variantTitle: "Small",
    imageUrl: null,
    quantity: 1,
    unitPriceIdr: 10000,
    weightGram: 500,
    lengthCm: 10,
    widthCm: 8,
    heightCm: 6,
    ...overrides,
  };
}

describe("cartSubtotalIdr", () => {
  it("returns 0 for an empty cart", () => {
    expect(cartSubtotalIdr([])).toBe(0);
  });

  it("computes a single item's price * quantity", () => {
    expect(cartSubtotalIdr([item({ unitPriceIdr: 15000, quantity: 3 })])).toBe(45000);
  });

  it("sums multiple items", () => {
    expect(
      cartSubtotalIdr([
        item({ unitPriceIdr: 10000, quantity: 2 }), // 20000
        item({ unitPriceIdr: 25000, quantity: 1 }), // 25000
        item({ unitPriceIdr: 5000, quantity: 4 }), //  20000
      ]),
    ).toBe(65000);
  });

  it("handles large quantities without overflow", () => {
    expect(cartSubtotalIdr([item({ unitPriceIdr: 100000, quantity: 1000 })])).toBe(100000000);
  });

  it("treats zero-price items as contributing 0", () => {
    expect(
      cartSubtotalIdr([
        item({ unitPriceIdr: 0, quantity: 5 }),
        item({ unitPriceIdr: 12000, quantity: 2 }),
      ]),
    ).toBe(24000);
  });
});

describe("cartTotalWeightGram", () => {
  it("returns 0 for an empty cart", () => {
    expect(cartTotalWeightGram([])).toBe(0);
  });

  it("aggregates weight * quantity across items", () => {
    expect(
      cartTotalWeightGram([
        item({ weightGram: 500, quantity: 2 }), // 1000
        item({ weightGram: 250, quantity: 3 }), //  750
      ]),
    ).toBe(1750);
  });

  it("delegates to domain calculateTotalWeightGram: skips non-positive weight/quantity", () => {
    // domain rule: weightGram<=0 or quantity<=0 contribute 0.
    expect(
      cartTotalWeightGram([
        item({ weightGram: 0, quantity: 5 }),
        item({ weightGram: 300, quantity: 0 }),
        item({ weightGram: 400, quantity: 2 }), // 800
      ]),
    ).toBe(800);
  });
});

describe("toShippingItems", () => {
  it("maps ResolvedCartItem fields to ShippingItem fields", () => {
    const mapped = toShippingItems([item()]);
    expect(mapped).toHaveLength(1);
    expect(mapped[0]).toEqual({
      name: "Product One", // <- productTitle
      description: "Small", // <- variantTitle
      valueIdr: 10000, //     <- unitPriceIdr
      weightGram: 500,
      lengthCm: 10,
      widthCm: 8,
      heightCm: 6,
      quantity: 1,
    });
  });

  it("falls back to sku when variantTitle is empty", () => {
    const mapped = toShippingItems([item({ variantTitle: "", sku: "SKU-FALLBACK" })]);
    expect(mapped[0].description).toBe("SKU-FALLBACK");
  });

  it("passes quantity and dimensions through unchanged", () => {
    const mapped = toShippingItems([
      item({ quantity: 7, lengthCm: 30, widthCm: 20, heightCm: 15 }),
    ]);
    expect(mapped[0].quantity).toBe(7);
    expect(mapped[0].lengthCm).toBe(30);
    expect(mapped[0].widthCm).toBe(20);
    expect(mapped[0].heightCm).toBe(15);
  });

  it("maps every item in the list", () => {
    const mapped = toShippingItems([item({ sku: "A" }), item({ sku: "B" }), item({ sku: "C" })]);
    expect(mapped).toHaveLength(3);
  });
});
