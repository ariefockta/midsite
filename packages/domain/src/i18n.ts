// Fallback bahasa storefront (Req 7.4, Property 18).

import type { Locale } from "@midsite/shared";

export const MISSING_TRANSLATION = "(missing translation)";

export type LocalizedContent = Partial<Record<Locale, string>>;

/**
 * Kembalikan terjemahan untuk locale yang diminta. Bila tidak tersedia,
 * fallback ke locale default. Bila tetap tidak tersedia, kembalikan sentinel
 * MISSING_TRANSLATION yang konsisten.
 *
 * Tidak pernah mengembalikan konten dari tenant lain — input fungsi ini sudah
 * di-scope ke satu tenant oleh caller.
 */
export function selectTranslation(
  content: LocalizedContent,
  locale: Locale,
  defaultLocale: Locale,
): string {
  const requested = content[locale];
  if (typeof requested === "string" && requested.length > 0) return requested;
  const fallback = content[defaultLocale];
  if (typeof fallback === "string" && fallback.length > 0) return fallback;
  return MISSING_TRANSLATION;
}
