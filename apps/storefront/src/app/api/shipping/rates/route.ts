// API route: GET /api/shipping/rates?postal_code=12345&weight=1000
// Returns shipping rates from Biteship (or stub)

import { NextRequest, NextResponse } from "next/server";
import { getShippingRates } from "@/lib/shipping";

export async function GET(req: NextRequest) {
  const postalCode = req.nextUrl.searchParams.get("postal_code") ?? "12560";
  const weight = Number(req.nextUrl.searchParams.get("weight") ?? "1000");

  const rates = await getShippingRates(postalCode, weight > 0 ? weight : 1000);
  return NextResponse.json({ rates });
}
