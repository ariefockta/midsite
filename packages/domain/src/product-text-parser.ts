// Pure, deterministic parser for the admin "paste text -> products" pipeline.
//
// This module is the LEGAL, provider-agnostic core of the AI-format feature:
// the merchant pastes free-form product text and we turn it into structured
// ParsedProduct records WITHOUT any network call, API key, or scraping. A real
// LLM provider (OpenAI/Anthropic/Gemini) can later replace this behind the same
// shape (see apps/admin/src/lib/ai/provider.ts), but this deterministic parser
// is what makes the whole feature runnable and unit-testable today.
//
// Design guarantees:
//  - PURE: no I/O, no Date.now(), no randomness. Same input => same output.
//  - Never throws on arbitrary text; empty/whitespace input => [].
//  - A product block needs a non-empty title to be emitted (blocks that are
//    only a price / blank are dropped).

export interface ParsedProduct {
  title: string;
  description: string;
  category?: string;
  /** Price in Indonesian Rupiah (integer), when a price was detected. */
  priceIdr?: number;
}

/**
 * Split pasted text into product blocks.
 *
 * Rule: a blank line (one or more empty/whitespace-only lines) separates
 * products. This lets a merchant paste several products at once, each as its
 * own paragraph. When there are no blank-line separators the whole text is a
 * single product.
 */
function splitBlocks(rawText: string): string[] {
  // Normalise newlines so Windows (\r\n) and Unix (\n) paste identically.
  const normalised = rawText.replace(/\r\n?/g, "\n");
  return normalised
    .split(/\n[ \t]*\n+/) // one or more blank lines
    .map((b) => b.trim())
    .filter((b) => b.length > 0);
}

// Matches a labelled category line, e.g. "Category: Shoes" or "Kategori : Tas".
// Case-insensitive on the label; the captured value is trimmed by the caller.
const CATEGORY_LINE = /^\s*(?:category|kategori)\s*[:\-]\s*(.+)$/i;

// Matches a labelled price line, e.g. "Price: Rp 50.000" or "Harga - 50000".
const PRICE_LINE = /^\s*(?:price|harga)\s*[:\-]\s*(.+)$/i;

/**
 * Detect an Indonesian Rupiah price inside a string and return it as an integer
 * number of rupiah, or undefined when no price is present.
 *
 * Handles:
 *  - "Rp 50.000", "Rp50.000", "IDR 1.250.000" (dot = thousands separator)
 *  - plain digits "50000"
 *  - a trailing "rb"/"ribu" shorthand ("50rb" -> 50000, "50 ribu" -> 50000)
 *  - a trailing "jt"/"juta" shorthand ("1,5jt" -> 1500000)
 *
 * Deterministic and conservative: it looks for the FIRST plausible amount.
 * Decimal commas are only honoured for the jt/juta shorthand (where "1,5jt"
 * is meaningful); elsewhere a comma is treated as a thousands separator.
 */
export function detectPriceIdr(input: string): number | undefined {
  if (typeof input !== "string") return undefined;
  const text = input.trim();
  if (!text) return undefined;

  // 1) juta / jt shorthand: "1,5 juta", "2jt" -> multiply by 1_000_000.
  const juta = text.match(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta)\b/i);
  if (juta && juta[1]) {
    const n = Number(juta[1].replace(",", "."));
    if (Number.isFinite(n) && n > 0) return Math.round(n * 1_000_000);
  }

  // 2) ribu / rb shorthand: "50 ribu", "50rb" -> multiply by 1_000.
  const ribu = text.match(/(\d+(?:[.,]\d+)?)\s*(?:rb|ribu)\b/i);
  if (ribu && ribu[1]) {
    const n = Number(ribu[1].replace(",", "."));
    if (Number.isFinite(n) && n > 0) return Math.round(n * 1_000);
  }

  // 3) Rp / IDR prefixed amount, dot/comma as thousands separators:
  //    "Rp 50.000", "IDR 1,250,000".
  const prefixed = text.match(/(?:rp|idr)\s*([\d.,]+)/i);
  if (prefixed && prefixed[1]) {
    const digits = prefixed[1].replace(/[.,]/g, "");
    if (digits.length > 0) {
      const n = Number(digits);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }

  // 4) Bare grouped number with thousands separators: "50.000", "1,250,000".
  //    Require at least one separator so a plain small integer in prose
  //    (e.g. a quantity "2") is not mistaken for a price here.
  const grouped = text.match(/\b(\d{1,3}(?:[.,]\d{3})+)\b/);
  if (grouped && grouped[1]) {
    const digits = grouped[1].replace(/[.,]/g, "");
    const n = Number(digits);
    if (Number.isFinite(n) && n > 0) return n;
  }

  // 5) Plain run of digits as a last resort: "50000".
  const plain = text.match(/\b(\d{3,})\b/);
  if (plain && plain[1]) {
    const n = Number(plain[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }

  return undefined;
}

/**
 * Parse a single product block (already trimmed, no surrounding blank lines)
 * into a ParsedProduct, or undefined when it has no usable title.
 *
 * Within a block:
 *  - A "Category:"/"Kategori:" line sets the category and is removed from the
 *    description.
 *  - A "Price:"/"Harga:" line sets the price and is removed from the
 *    description.
 *  - The FIRST remaining line is the title; the rest form the description.
 *  - If no labelled price line was found, we scan the whole block for a price
 *    (so "Sepatu Lari\nRp 250.000" still captures the price) and strip a line
 *    that is ONLY a price from the description.
 */
function parseBlock(block: string): ParsedProduct | undefined {
  const lines = block.split("\n").map((l) => l.trim());

  let category: string | undefined;
  let priceIdr: number | undefined;
  const contentLines: string[] = [];

  for (const line of lines) {
    if (line.length === 0) continue;

    const catMatch = line.match(CATEGORY_LINE);
    if (catMatch && catMatch[1]) {
      const value = catMatch[1].trim();
      if (value) category = value;
      continue;
    }

    const priceMatch = line.match(PRICE_LINE);
    if (priceMatch && priceMatch[1]) {
      const p = detectPriceIdr(priceMatch[1]);
      if (p !== undefined) priceIdr = p;
      continue;
    }

    contentLines.push(line);
  }

  if (contentLines.length === 0) return undefined;

  // A line that is ONLY a price (optionally Rp/IDR prefixed, with rb/jt
  // shorthand) is not a title. Detect it so a block that is nothing but a
  // price is dropped rather than turned into a product titled "Rp 50.000".
  const isPriceOnly = (line: string): boolean =>
    /^\s*(?:rp|idr)?\s*[\d.,]+\s*(?:rb|ribu|jt|juta)?\s*$/i.test(line) &&
    detectPriceIdr(line) !== undefined;

  // If the first content line is price-only, recover the price from it and use
  // the next non-price line as the title. If every content line is price-only,
  // there is no real title and the block is dropped.
  let priceOnlyLead: number | undefined;
  while (contentLines.length > 0 && isPriceOnly(contentLines[0]!)) {
    const p = detectPriceIdr(contentLines[0]!);
    if (p !== undefined && priceOnlyLead === undefined) priceOnlyLead = p;
    contentLines.shift();
  }
  if (priceOnlyLead !== undefined && priceIdr === undefined) priceIdr = priceOnlyLead;

  if (contentLines.length === 0) return undefined;

  const title = contentLines[0]!.trim();
  if (!title) return undefined;

  let descriptionLines = contentLines.slice(1);

  // If no labelled price line was present, try to recover a price from the
  // body and drop any line that is purely a price from the description.
  if (priceIdr === undefined) {
    for (const line of descriptionLines) {
      const p = detectPriceIdr(line);
      if (p !== undefined) {
        priceIdr = p;
        break;
      }
    }
    if (priceIdr !== undefined) {
      descriptionLines = descriptionLines.filter((line) => {
        // Drop a line that is ONLY a price (optionally Rp/IDR prefixed),
        // keep lines where the price is embedded in real prose.
        return !/^\s*(?:rp|idr)?\s*[\d.,]+\s*(?:rb|ribu|jt|juta)?\s*$/i.test(line);
      });
    }
  }

  const description = descriptionLines.join("\n").trim();

  const result: ParsedProduct = { title, description };
  if (category !== undefined) result.category = category;
  if (priceIdr !== undefined) result.priceIdr = priceIdr;
  return result;
}

/**
 * Parse pasted free-form text into zero or more ParsedProduct records.
 * Pure and deterministic. Empty / whitespace-only input returns [].
 */
export function parseProductsFromText(rawText: string): ParsedProduct[] {
  if (typeof rawText !== "string") return [];
  const blocks = splitBlocks(rawText);
  const out: ParsedProduct[] = [];
  for (const block of blocks) {
    const parsed = parseBlock(block);
    if (parsed) out.push(parsed);
  }
  return out;
}
