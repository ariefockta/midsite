// Shipping adapter interface (Req 10, Property 6)
// Implementasi: Biteship (primary), RajaOngkir (stub)

export interface ShippingQuoteRequest {
  originPostalCode: string;
  destinationPostalCode: string;
  totalWeightGram: number;
  itemValue?: number;
  items?: ShippingItem[];
}

export interface ShippingItem {
  name: string;
  description?: string;
  valueIdr: number;
  weightGram: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  quantity: number;
}

export interface ShippingRate {
  courierCode: string;
  courierName: string;
  serviceCode: string;
  serviceName: string;
  durationDays: string;
  priceIdr: number;
}

export interface ShippingAdapter {
  quote(req: ShippingQuoteRequest): Promise<ShippingRate[]>;
}

export function calculateTotalWeightGram(
  items: ReadonlyArray<Pick<ShippingItem, "weightGram" | "quantity">>,
): number {
  return items.reduce((total, item) => {
    if (!Number.isFinite(item.weightGram) || !Number.isFinite(item.quantity)) return total;
    if (item.weightGram <= 0 || item.quantity <= 0) return total;
    return total + Math.ceil(item.weightGram) * Math.floor(item.quantity);
  }, 0);
}
