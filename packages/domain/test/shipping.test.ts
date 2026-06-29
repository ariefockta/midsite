import { describe, expect, test } from "vitest";
import { calculateTotalWeightGram } from "../src/shipping";

describe("shipping weight", () => {
  test("mengalikan berat per unit dengan kuantitas setiap varian", () => {
    expect(calculateTotalWeightGram([
      { weightGram: 250, quantity: 2 },
      { weightGram: 1200, quantity: 1 },
    ])).toBe(1700);
  });

  test("mengabaikan berat atau kuantitas tidak valid", () => {
    expect(calculateTotalWeightGram([
      { weightGram: 500, quantity: 2 },
      { weightGram: -1, quantity: 3 },
      { weightGram: Number.NaN, quantity: 1 },
      { weightGram: 100, quantity: 0 },
    ])).toBe(1000);
  });

  test("membulatkan berat ke atas dan kuantitas ke bawah", () => {
    expect(calculateTotalWeightGram([
      { weightGram: 100.2, quantity: 2.9 },
    ])).toBe(202);
  });
});
