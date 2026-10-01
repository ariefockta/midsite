// Area search API — proxy to Biteship /v1/maps/areas
// Returns postal code + area name suggestions for autocomplete
import { NextRequest, NextResponse } from "next/server";

const BITESHIP_API_KEY = process.env.BITESHIP_API_KEY ?? "";
const BITESHIP_BASE = "https://api.biteship.com/v1";

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("input") ?? "";
  if (!input || input.length < 3) {
    return NextResponse.json({ areas: [] });
  }

  if (!BITESHIP_API_KEY) {
    // ponytail: stub fallback when no API key — return empty
    return NextResponse.json({ areas: [] });
  }

  try {
    const res = await fetch(
      `${BITESHIP_BASE}/maps/areas?countries=ID&input=${encodeURIComponent(input)}&type=single`,
      { headers: { Authorization: `Bearer ${BITESHIP_API_KEY}` }, cache: "no-store" },
    );

    if (!res.ok) {
      console.error("[areas] Biteship error:", res.status);
      return NextResponse.json({ areas: [] });
    }

    const data = await res.json();
    // Biteship returns { areas: [{ id, name, country_name, ... postal_code }] }
    const areas = (data.areas ?? []).slice(0, 10).map((a: Record<string, string>) => ({
      id: a.id,
      name: a.name,
      postalCode: a.postal_code,
    }));

    return NextResponse.json({ areas });
  } catch (e) {
    console.error("[areas] Fetch failed:", e);
    return NextResponse.json({ areas: [] });
  }
}
