// API route: GET /api/shipping/rates?postal_code=12345
// Returns shipping rates from Biteship (or stub)

import { NextRequest, NextResponse } from "next/server";
import { getShippingRates, getTenantShippingOriginPostalCode } from "@/lib/shipping";
import { TENANT_HEADER } from "@/lib/tenant";
import { readCart } from "@/lib/cart-store";
import { cartTotalWeightGram, resolveCartItems, toShippingItems } from "@/lib/cart-pricing";

export async function GET(req: NextRequest) {
  const postalCode = req.nextUrl.searchParams.get("postal_code") ?? "";
  const tenantId = req.headers.get(TENANT_HEADER) ?? "";
  if (!tenantId || !/^\d{5}$/.test(postalCode)) {
    return NextResponse.json(
      { rates: [], error: "Tenant dan kode pos tujuan wajib valid" },
      { status: 400 },
    );
  }

  const cart = await readCart(tenantId);
  const items = await resolveCartItems(tenantId, cart);
  if (items.length === 0) {
    return NextResponse.json({ rates: [], error: "Keranjang kosong" }, { status: 400 });
  }
  const totalWeightGram = cartTotalWeightGram(items);
  const originPostalCode = await getTenantShippingOriginPostalCode(tenantId);
  const rates = await getShippingRates(
    postalCode,
    totalWeightGram,
    originPostalCode,
    toShippingItems(items),
  );
  return NextResponse.json({ rates, totalWeightGram });
}
