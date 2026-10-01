import { describe, expect, test } from "vitest";
import { parseProductsFromText, detectPriceIdr } from "../src/product-text-parser";

describe("detectPriceIdr", () => {
  test("Rp with dot thousands separator", () => {
    expect(detectPriceIdr("Rp 50.000")).toBe(50000);
    expect(detectPriceIdr("Rp50.000")).toBe(50000);
    expect(detectPriceIdr("IDR 1.250.000")).toBe(1250000);
  });

  test("plain digits", () => {
    expect(detectPriceIdr("50000")).toBe(50000);
  });

  test("ribu / rb shorthand", () => {
    expect(detectPriceIdr("50rb")).toBe(50000);
    expect(detectPriceIdr("50 ribu")).toBe(50000);
  });

  test("juta / jt shorthand with decimal comma", () => {
    expect(detectPriceIdr("1,5jt")).toBe(1500000);
    expect(detectPriceIdr("2 juta")).toBe(2000000);
  });

  test("grouped number without currency prefix", () => {
    expect(detectPriceIdr("harga 1,250,000 nego")).toBe(1250000);
  });

  test("no price present", () => {
    expect(detectPriceIdr("sepatu lari ringan")).toBeUndefined();
    expect(detectPriceIdr("")).toBeUndefined();
  });

  test("small bare integer in prose is not a price", () => {
    expect(detectPriceIdr("isi 2 pasang")).toBeUndefined();
  });
});

describe("parseProductsFromText", () => {
  test("empty / whitespace input returns []", () => {
    expect(parseProductsFromText("")).toEqual([]);
    expect(parseProductsFromText("   \n\n  \t ")).toEqual([]);
    // non-string guard
    expect(parseProductsFromText(undefined as unknown as string)).toEqual([]);
  });

  test("single product: first line title, rest description", () => {
    const out = parseProductsFromText("Sepatu Lari\nRingan dan nyaman\nCocok untuk marathon");
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual({
      title: "Sepatu Lari",
      description: "Ringan dan nyaman\nCocok untuk marathon",
    });
  });

  test("price on its own line is captured and stripped from description", () => {
    const out = parseProductsFromText("Sepatu Lari\nRingan dan nyaman\nRp 250.000");
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual({
      title: "Sepatu Lari",
      description: "Ringan dan nyaman",
      priceIdr: 250000,
    });
  });

  test("labelled Harga and Kategori lines set fields and are removed", () => {
    const out = parseProductsFromText(
      "Tas Kulit\nTas kulit asli buatan tangan\nKategori: Fashion\nHarga: Rp 350.000",
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual({
      title: "Tas Kulit",
      description: "Tas kulit asli buatan tangan",
      category: "Fashion",
      priceIdr: 350000,
    });
  });

  test("labelled English Category and Price work too", () => {
    const out = parseProductsFromText(
      "Running Shoes\nLightweight trainers\nCategory: Footwear\nPrice: 250000",
    );
    expect(out[0]).toEqual({
      title: "Running Shoes",
      description: "Lightweight trainers",
      category: "Footwear",
      priceIdr: 250000,
    });
  });

  test("multiple products split on blank lines", () => {
    const text = [
      "Sepatu Lari",
      "Ringan dan nyaman",
      "Rp 250.000",
      "",
      "Tas Kulit",
      "Tas kulit asli",
      "Kategori: Fashion",
      "Harga: 350rb",
    ].join("\n");
    const out = parseProductsFromText(text);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({
      title: "Sepatu Lari",
      description: "Ringan dan nyaman",
      priceIdr: 250000,
    });
    expect(out[1]).toEqual({
      title: "Tas Kulit",
      description: "Tas kulit asli",
      category: "Fashion",
      priceIdr: 350000,
    });
  });

  test("CRLF (Windows) line endings behave the same as LF", () => {
    const out = parseProductsFromText("Sepatu Lari\r\nRingan\r\n\r\nTas Kulit\r\nAsli");
    expect(out).toHaveLength(2);
    expect(out[0]!.title).toBe("Sepatu Lari");
    expect(out[1]!.title).toBe("Tas Kulit");
  });

  test("block with no title (price only) is dropped", () => {
    const out = parseProductsFromText("Rp 50.000");
    expect(out).toEqual([]);
  });

  test("title-only block yields empty description, no price/category", () => {
    const out = parseProductsFromText("Kaos Polos");
    expect(out).toEqual([{ title: "Kaos Polos", description: "" }]);
  });

  test("deterministic: same input always same output", () => {
    const text = "Sepatu Lari\nRingan\nRp 250.000\n\nTas Kulit\nAsli";
    expect(parseProductsFromText(text)).toEqual(parseProductsFromText(text));
  });
});
