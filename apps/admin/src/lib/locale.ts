// Locale management — simpan di cookie, baca dari server/client
import "server-only";
import { cookies } from "next/headers";
import type { Locale } from "@midsite/shared/i18n";

const COOKIE_NAME = "midsite_locale";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const val = store.get(COOKIE_NAME)?.value;
  if (val === "en" || val === "id") return val;
  return "id"; // default Bahasa Indonesia
}
