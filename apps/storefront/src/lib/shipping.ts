// Biteship shipping rate fetcher (Req 10.1-10.3)
// Fallback: flat rate Rp 15.000 jika BITESHIP_API_KEY tidak diset

import "server-only";
import type { ShippingItem, ShippingRate } from "@midsite/domain/shipping";
import { serviceHeaders } from "@/lib/postgrest-service";

const BITESHIP_API_KEY = process.env.BITESHIP_API_KEY ?? "";
const BITESHIP_BASE = "https://api.biteship.com/v1";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const ALLOW_FLAT_RATE_FALLBACK =
  process.env.NODE_ENV !== "production" ||
  process.env.ALLOW_FLAT_RATE_SHIPPING_FALLBACK === "true";

// Default merchant origin (Jakarta Selatan) — akan diambil dari tenant settings nanti
const DEFAULT_ORIGIN = "12560";

export async function getTenantShippingOriginPostalCode(tenantId: string): Promise<string> {
  const response = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return DEFAULT_ORIGIN;
  const settings = (await response.json())[0]?.content_json?.shippingOrigin;
  const postalCode = String(settings?.postalCode ?? "");
  return /^\d{5}$/.test(postalCode) ? postalCode : DEFAULT_ORIGIN;
}

export async function getShippingRates(
  destinationPostalCode: string,
  totalWeightGram: number,
  originPostalCode = DEFAULT_ORIGIN,
  items: ShippingItem[] = [],
): Promise<ShippingRate[]> {
  if (!BITESHIP_API_KEY) {
    return ALLOW_FLAT_RATE_FALLBACK ? [
      { courierCode: "jne", courierName: "JNE", serviceCode: "REG", serviceName: "Reguler", durationDays: "3-5", priceIdr: 15000 },
      { courierCode: "jnt", courierName: "J&T", serviceCode: "EZ", serviceName: "Express", durationDays: "2-4", priceIdr: 18000 },
      { courierCode: "sicepat", courierName: "SiCepat", serviceCode: "REG", serviceName: "Reguler", durationDays: "3-5", priceIdr: 14000 },
    ] : [];
  }

  try {
    const res = await fetch(`${BITESHIP_BASE}/rates/couriers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${BITESHIP_API_KEY}`,
      },
      body: JSON.stringify({
        origin_postal_code: Number(/^\d{5}$/.test(originPostalCode) ? originPostalCode : DEFAULT_ORIGIN),
        destination_postal_code: Number(destinationPostalCode),
        couriers: "jne,jnt,sicepat",
        items: items.length > 0
          ? items.map((item) => ({
              name: item.name.slice(0, 100),
              description: (item.description || item.name).slice(0, 255),
              value: Math.max(1, Math.floor(item.valueIdr)),
              length: Math.max(1, Math.ceil(item.lengthCm)),
              width: Math.max(1, Math.ceil(item.widthCm)),
              height: Math.max(1, Math.ceil(item.heightCm)),
              weight: Math.max(1, Math.ceil(item.weightGram)),
              quantity: Math.max(1, Math.floor(item.quantity)),
            }))
          : [{
              name: "Pesanan toko",
              description: "Produk ecommerce",
              value: 10000,
              length: 10,
              width: 10,
              height: 10,
              weight: Math.max(1, Math.ceil(totalWeightGram)),
              quantity: 1,
            }],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("[shipping] Biteship error:", res.status);
      return ALLOW_FLAT_RATE_FALLBACK ? getFallbackRates() : [];
    }

    const data = await res.json();
    const rates: ShippingRate[] = [];

    for (const courier of data.pricing ?? []) {
      rates.push({
        courierCode: courier.courier_code ?? "",
        courierName: courier.courier_name ?? "",
        serviceCode: courier.courier_service_code ?? "",
        serviceName: courier.courier_service_name ?? "",
        durationDays: courier.duration ?? "3-5 hari",
        priceIdr: courier.price ?? 15000,
      });
    }

    return rates.length > 0
      ? rates
      : ALLOW_FLAT_RATE_FALLBACK ? getFallbackRates() : [];
  } catch (e) {
    console.error("[shipping] Biteship fetch failed:", e);
    return ALLOW_FLAT_RATE_FALLBACK ? getFallbackRates() : [];
  }
}

function getFallbackRates(): ShippingRate[] {
  return [
    { courierCode: "flat", courierName: "Pengiriman Reguler", serviceCode: "REG", serviceName: "Flat Rate", durationDays: "3-5", priceIdr: 15000 },
  ];
}
