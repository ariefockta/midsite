// PBT untuk slugify (Property 19, Requirement 16.5).
import { describe, expect, test } from "vitest";
import * as fc from "fast-check";
import { slugify } from "../src/slugify";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe("slugify", () => {
  test("PROP-19: result either empty or matches regex /^[a-z0-9]+(-[a-z0-9]+)*$/", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const slug = slugify(s);
        if (slug.length > 0) expect(slug).toMatch(SLUG_RE);
      }),
      { numRuns: 300 },
    );
  });

  test("PROP-19: never starts or ends with hyphen", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const slug = slugify(s);
        if (slug.length > 0) {
          expect(slug.startsWith("-")).toBe(false);
          expect(slug.endsWith("-")).toBe(false);
        }
      }),
      { numRuns: 300 },
    );
  });

  test("PROP-19: length always <= 255", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 1000 }), (s) => {
        expect(slugify(s).length).toBeLessThanOrEqual(255);
      }),
      { numRuns: 200 },
    );
  });

  test("PROP-19: idempotent — slugify(slugify(s)) === slugify(s)", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const once = slugify(s);
        const twice = slugify(once);
        expect(twice).toBe(once);
      }),
      { numRuns: 300 },
    );
  });

  test("PROP-19: examples", () => {
    expect(slugify("Kaos Polos Hitam")).toBe("kaos-polos-hitam");
    expect(slugify("  spaces  ")).toBe("spaces");
    expect(slugify("Café & Bistro")).toBe("cafe-bistro");
    expect(slugify("---leading---trailing---")).toBe("leading-trailing");
    expect(slugify("123 abc 456")).toBe("123-abc-456");
    expect(slugify("")).toBe("");
    expect(slugify("???")).toBe("");
  });
});
