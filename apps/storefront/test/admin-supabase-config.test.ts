import { describe, expect, it } from "vitest";
import { resolveSupabaseConfig } from "../../admin/src/lib/supabase/config";
import { resolveSupabaseConfig as resolveStorefrontSupabaseConfig } from "../src/lib/supabase/config";

describe("Supabase public configuration", () => {
  it("requires the project URL and publishable key", () => {
    expect(() => resolveSupabaseConfig({})).toThrow(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be configured",
    );
  });

  it("returns trimmed URL and publishable key", () => {
    expect(resolveSupabaseConfig({
      NEXT_PUBLIC_SUPABASE_URL: " https://project-ref.supabase.co ",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: " sb_publishable_example ",
    })).toEqual({
      url: "https://project-ref.supabase.co",
      publishableKey: "sb_publishable_example",
    });
  });

  it("uses the same required public config in the storefront", () => {
    expect(() => resolveStorefrontSupabaseConfig({})).toThrow(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be configured",
    );
  });
});
