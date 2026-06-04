// Biteship shipping rate fetcher (Req 10.1-10.3)
// Fallback: flat rate Rp 15.000 jika BITESHIP_API_KEY tidak diset

import "server-only";
import type { ShippingRate } from "@midsite/domain/shipping";

const BITESHIP_API_KEY = process.env.BITESHIP_API_KEY ?? "";
const BITESHIP_BASE = "https://api.biteship.com/v1";

// Default merchant origin (Jakarta Selatan) — akan diambil dari tenant settings nanti
const DEFAULT_ORIGIN = "12560";

export async function getShippingRates(
  destinationPostalCode: string,
  totalWeightGram: number,
): Promise<ShippingRate[]> {
  if (!BITESHIP_API_KEY) {
    // Stub: return flat rates tanpa API call
    return [
      { courierCode: "jne", courierName: "JNE", serviceCode: "REG", serviceName: "Reguler", durationDays: "3-5", priceIdr: 15000 },
      { courierCode: "jnt", courierName: "J&T", serviceCode: "EZ", serviceName: "Express", durationDays: "2-4", priceIdr: 18000 },
      { courierCode: "sicepat", courierName: "SiCepat", serviceCode: "REG", serviceName: "Reguler", durationDays: "3-5", priceIdr: 14000 },
    ];
  }

  try {
    const res = await fetch(`${BITESHIP_BASE}/rates/couriers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${BITESHIP_API_KEY}`,
      },
      body: JSON.stringify({
        origin_postal_code: DEFAULT_ORIGIN,
        destination_postal_code: destinationPostalCode,
        couriers: "jne,jnt,sicepat",
        items: [{ weight: totalWeightGram }],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("[shipping] Biteship error:", res.status);
      return getFallbackRates();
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

    return rates.length > 0 ? rates : getFallbackRates();
  } catch (e) {
    console.error("[shipping] Biteship fetch failed:", e);
    return getFallbackRates();
  }
}

function getFallbackRates(): ShippingRate[] {
  return [
    { courierCode: "flat", courierName: "Pengiriman Reguler", serviceCode: "REG", serviceName: "Flat Rate", durationDays: "3-5", priceIdr: 15000 },
  ];
}
