// API route to switch locale: POST /api/locale?lang=en|id
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang");
  if (lang !== "id" && lang !== "en") {
    return NextResponse.json({ error: "Invalid lang" }, { status: 400 });
  }
  const store = await cookies();
  store.set("midsite_locale", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return NextResponse.json({ locale: lang });
}
