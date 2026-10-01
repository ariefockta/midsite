// Provider-agnostic AI text-formatting seam for the admin
// "paste text -> format -> create products" pipeline.
//
// This is the LEGAL alternative to marketplace scraping: a merchant pastes
// product text and an AiTextFormatter turns it into structured ParsedProduct[].
//
// Today the ONLY implementation is StubAiFormatter, a deterministic parser that
// makes NO network call and needs NO API key, so the feature builds, typechecks
// and runs end-to-end without any provider configured. A real LLM provider
// (OpenAI / Anthropic / Gemini) can be added later behind this same interface
// without touching the UI or the server action -- see the TODO seam below.
//
// IMPORTANT: do not throw at import time for a missing key. Only a real
// provider's formatProducts() call would need credentials; the stub never does.

import { parseProductsFromText, type ParsedProduct } from "@midsite/domain";

export type { ParsedProduct };

/**
 * The contract every AI formatter (stub or real provider) implements. The UI
 * and server action depend ONLY on this shape, so swapping in a real provider
 * is a one-line change in getAiFormatter().
 */
export interface AiTextFormatter {
  /** Human-readable id of the active implementation, for logging/UI. */
  readonly provider: string;
  formatProducts(
    rawText: string,
    opts?: { defaultLocale?: string },
  ): Promise<ParsedProduct[]>;
}

/**
 * Deterministic, offline formatter. Delegates to the PURE parser in
 * @midsite/domain (parseProductsFromText) so the parsing logic is unit-tested
 * directly without going through this async wrapper.
 */
export class StubAiFormatter implements AiTextFormatter {
  readonly provider = "stub";

  async formatProducts(
    rawText: string,
    _opts?: { defaultLocale?: string },
  ): Promise<ParsedProduct[]> {
    // Pure, synchronous parse wrapped in the async contract. No network, no key.
    return parseProductsFromText(rawText);
  }
}

// ---------------------------------------------------------------------------
// TODO (future task -- NOT implemented here): real LLM provider seam.
//
// To plug in a real provider, add an implementation of AiTextFormatter that
// calls the provider's API, reading its key from env, e.g.:
//
//   class OpenAiFormatter implements AiTextFormatter {
//     readonly provider = "openai";
//     async formatProducts(rawText, opts) {
//       const key = process.env.OPENAI_API_KEY;       // read here, NOT at import
//       if (!key) throw new Error("OPENAI_API_KEY not set");
//       // call the API, map the response to ParsedProduct[], return it
//     }
//   }
//
// Then extend getAiFormatter()'s switch below to return it when
// AI_PROVIDER === "openai" (and likewise "anthropic" / "gemini"). Add the SDK
// dependency and the env var (OPENAI_API_KEY / ANTHROPIC_API_KEY /
// GEMINI_API_KEY) at that time -- this task intentionally ships NO SDK and
// requires NO key. Keep the stub as the default so the feature still runs
// when no provider is configured.
// ---------------------------------------------------------------------------

/**
 * Select the active formatter from the AI_PROVIDER env var. Defaults to the
 * deterministic stub when unset or when a provider is named but not yet
 * implemented. Never throws for a missing key -- only a real provider's
 * formatProducts() call would.
 */
export function getAiFormatter(): AiTextFormatter {
  const provider = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();

  switch (provider) {
    // case "openai":    return new OpenAiFormatter();     // future task
    // case "anthropic": return new AnthropicFormatter();  // future task
    // case "gemini":    return new GeminiFormatter();      // future task
    case "":
    case "stub":
    default:
      // No provider configured (or an unknown/unimplemented one named):
      // fall back to the deterministic stub so the feature always runs.
      return new StubAiFormatter();
  }
}
