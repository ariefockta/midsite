// Shipping adapter interface (Req 10, Property 6)
// Implementasi: Biteship (primary), RajaOngkir (stub)

export interface ShippingQuoteRequest {
  originPostalCode: string;
  destinationPostalCode: string;
  totalWeightGram: number;
  itemValue?: number;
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
