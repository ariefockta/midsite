// PBT untuk i18n.selectTranslation (Property 18, Requirements 7.3/7.4).
import { describe, expect, test } from "vitest";
import * as fc from "fast-check";
import { MISSING_TRANSLATION, selectTranslation } from "../src/i18n";

const arbContent = fc.record({
  id: fc.option(fc.string({ minLength: 1 })),
  en: fc.option(fc.string({ minLength: 1 })),
});

describe("selectTranslation", () => {
  test("PROP-18: returns content[locale] when present", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), fc.string({ minLength: 1 }), (idVal, enVal) => {
        expect(selectTranslation({ id: idVal, en: enVal }, "id", "id")).toBe(idVal);
        expect(selectTranslation({ id: idVal, en: enVal }, "en", "id")).toBe(enVal);
      }),
      { numRuns: 100 },
    );
  });

  test("PROP-18: falls back to default locale", () => {
    expect(selectTranslation({ id: "halo" }, "en", "id")).toBe("halo");
    expect(selectTranslation({ en: "hello" }, "id", "en")).toBe("hello");
  });

  test("PROP-18: returns sentinel when both locale and default are missing", () => {
    expect(selectTranslation({}, "id", "en")).toBe(MISSING_TRANSLATION);
  });

  test("PROP-18: never throws on arbitrary content", () => {
    fc.assert(
      fc.property(arbContent, fc.constantFrom("id" as const, "en" as const), (content, locale) => {
        const c: Record<string, string> = {};
        if (content.id) c.id = content.id;
        if (content.en) c.en = content.en;
        const r = selectTranslation(c, locale, "id");
        expect(typeof r).toBe("string");
        expect(r.length).toBeGreaterThan(0);
      }),
      { numRuns: 200 },
    );
  });
});
