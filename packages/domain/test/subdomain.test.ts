// PBT untuk validateSubdomain (Property 11, Requirements 1.2/1.3).
import { describe, expect, test } from "vitest";
import * as fc from "fast-check";
import { isValidSubdomain, validateSubdomain } from "../src/subdomain";

describe("validateSubdomain", () => {
  test("PROP-11: rejects too short or too long", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 0, maxLength: 2 }), (s) => {
        expect(isValidSubdomain(s)).toBe(false);
      }),
      { numRuns: 100 },
    );
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z0-9]{31,60}$/),
        (s) => {
          expect(isValidSubdomain(s)).toBe(false);
        },
      ),
      { numRuns: 50 },
    );
  });

  test("PROP-11: accepts valid lowercase alphanumeric+hyphen between 3-30 chars", () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/),
        (s) => {
          if (s.length >= 3 && s.length <= 30) {
            const r = validateSubdomain(s);
            // Either valid or reserved (reserved list is small)
            expect(r.valid || r.reason === "reserved").toBe(true);
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  test("PROP-11: rejects reserved subdomains", () => {
    expect(isValidSubdomain("admin")).toBe(false);
    expect(isValidSubdomain("api")).toBe(false);
    expect(isValidSubdomain("www")).toBe(false);
  });

  test("PROP-11: rejects uppercase, underscore, dot", () => {
    expect(isValidSubdomain("MyShop")).toBe(false);
    expect(isValidSubdomain("my_shop")).toBe(false);
    expect(isValidSubdomain("my.shop")).toBe(false);
  });

  test("PROP-11: rejects leading/trailing hyphen", () => {
    expect(isValidSubdomain("-shop")).toBe(false);
    expect(isValidSubdomain("shop-")).toBe(false);
  });

  test("PROP-11: accepts known good examples", () => {
    expect(isValidSubdomain("toko-saya")).toBe(true);
    expect(isValidSubdomain("merchant123")).toBe(true);
    expect(isValidSubdomain("a-b-c")).toBe(true);
  });
});
