// PBT untuk applyVoucher (Property 16, Requirements 9.2-9.5).
import { describe, expect, test } from "vitest";
import * as fc from "fast-check";
import { applyVoucher, type Voucher } from "../src/voucher";

const arbDate = fc.date({
  min: new Date("2020-01-01"),
  max: new Date("2030-12-31"),
});

const arbPercentVoucher = fc.record({
  code: fc.string({ minLength: 1 }),
  discountType: fc.constant<"percent">("percent"),
  discountValue: fc.integer({ min: 1, max: 100 }),
  minPurchaseIdr: fc.integer({ min: 0, max: 1_000_000 }),
  maxDiscountIdr: fc.option(fc.integer({ min: 0, max: 5_000_000 }), { nil: null }),
  startsAt: arbDate,
  endsAt: arbDate,
  usageLimit: fc.integer({ min: 1, max: 1000 }),
  usageCount: fc.integer({ min: 0, max: 1000 }),
});

const arbNominalVoucher = fc.record({
  code: fc.string({ minLength: 1 }),
  discountType: fc.constant<"nominal">("nominal"),
  discountValue: fc.integer({ min: 1, max: 5_000_000 }),
  minPurchaseIdr: fc.integer({ min: 0, max: 1_000_000 }),
  maxDiscountIdr: fc.constant(null),
  startsAt: arbDate,
  endsAt: arbDate,
  usageLimit: fc.integer({ min: 1, max: 1000 }),
  usageCount: fc.integer({ min: 0, max: 1000 }),
});

const arbVoucher = fc.oneof(arbPercentVoucher, arbNominalVoucher) as fc.Arbitrary<Voucher>;
const arbSubtotal = fc.integer({ min: 0, max: 50_000_000 });

describe("applyVoucher", () => {
  test("PROP-16: discount always within [0, subtotal]", () => {
    fc.assert(
      fc.property(arbSubtotal, arbVoucher, arbDate, (subtotal, voucher, now) => {
        const r = applyVoucher(subtotal, voucher, now);
        if (r.kind === "accepted") {
          expect(r.discountIdr).toBeGreaterThanOrEqual(0);
          expect(r.discountIdr).toBeLessThanOrEqual(subtotal);
        }
      }),
      { numRuns: 300 },
    );
  });

  test("PROP-16: rejected when usage_count >= usage_limit", () => {
    fc.assert(
      fc.property(arbSubtotal, arbVoucher, arbDate, (subtotal, voucher, now) => {
        const v: Voucher = { ...voucher, usageCount: voucher.usageLimit };
        const r = applyVoucher(subtotal, v, now);
        if (r.kind === "rejected") {
          // accepted other rejection reasons may take precedence; here we only
          // assert it's not accepted.
          expect(r.kind).toBe("rejected");
        } else {
          // if accepted somehow, test fails
          expect(r.kind).toBe("rejected");
        }
      }),
      { numRuns: 200 },
    );
  });

  test("PROP-16: rejected when subtotal < minPurchase", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100_000 }),
        arbVoucher,
        arbDate,
        (subtotal, voucher, now) => {
          const v: Voucher = { ...voucher, minPurchaseIdr: subtotal + 1, usageCount: 0 };
          const r = applyVoucher(subtotal, v, now);
          expect(r.kind).toBe("rejected");
        },
      ),
      { numRuns: 200 },
    );
  });

  test("PROP-16: rejected when now < startsAt", () => {
    fc.assert(
      fc.property(arbSubtotal, arbPercentVoucher, (subtotal, voucher) => {
        const v: Voucher = {
          ...voucher,
          startsAt: new Date("2050-01-01"),
          endsAt: new Date("2051-01-01"),
        };
        const r = applyVoucher(subtotal, v, new Date("2024-01-01"));
        expect(r.kind).toBe("rejected");
        if (r.kind === "rejected") expect(r.reason).toBe("not_started");
      }),
      { numRuns: 100 },
    );
  });

  test("PROP-16: rejected when now > endsAt", () => {
    fc.assert(
      fc.property(arbSubtotal, arbPercentVoucher, (subtotal, voucher) => {
        const v: Voucher = {
          ...voucher,
          startsAt: new Date("2020-01-01"),
          endsAt: new Date("2021-01-01"),
        };
        const r = applyVoucher(subtotal, v, new Date("2024-01-01"));
        expect(r.kind).toBe("rejected");
        if (r.kind === "rejected") expect(r.reason).toBe("expired");
      }),
      { numRuns: 100 },
    );
  });

  test("PROP-16: percent voucher with maxDiscount caps the discount", () => {
    const v: Voucher = {
      code: "TEST",
      discountType: "percent",
      discountValue: 50, // 50%
      minPurchaseIdr: 0,
      maxDiscountIdr: 10_000,
      startsAt: new Date("2020-01-01"),
      endsAt: new Date("2030-01-01"),
      usageLimit: 100,
      usageCount: 0,
    };
    const r = applyVoucher(1_000_000, v, new Date("2025-01-01"));
    expect(r.kind).toBe("accepted");
    if (r.kind === "accepted") expect(r.discountIdr).toBe(10_000);
  });

  test("PROP-16: nominal voucher example", () => {
    const v: Voucher = {
      code: "TEST",
      discountType: "nominal",
      discountValue: 25_000,
      minPurchaseIdr: 50_000,
      startsAt: new Date("2020-01-01"),
      endsAt: new Date("2030-01-01"),
      usageLimit: 100,
      usageCount: 0,
    };
    const r = applyVoucher(100_000, v, new Date("2025-01-01"));
    expect(r.kind).toBe("accepted");
    if (r.kind === "accepted") expect(r.discountIdr).toBe(25_000);
  });
});
