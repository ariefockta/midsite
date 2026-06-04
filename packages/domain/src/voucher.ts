// Validasi & aplikasi voucher pure (Requirement 9.1-9.5, Property 16).

export type DiscountType = "percent" | "nominal";

export interface Voucher {
  code: string;
  discountType: DiscountType;
  /**
   * Nilai diskon. Untuk percent = 1..100. Untuk nominal = rupiah > 0.
   */
  discountValue: number;
  minPurchaseIdr: number;
  /**
   * Hanya berlaku untuk percent. Bila null/undefined, tidak ada batas atas.
   */
  maxDiscountIdr?: number | null;
  startsAt: Date;
  endsAt: Date;
  usageLimit: number;
  usageCount: number;
}

export type ApplyVoucherResult =
  | { kind: "accepted"; discountIdr: number }
  | { kind: "rejected"; reason: VoucherRejectReason };

export type VoucherRejectReason =
  | "not_started"
  | "expired"
  | "usage_limit_reached"
  | "below_min_purchase"
  | "invalid_discount_value";

/**
 * Hitung diskon voucher untuk subtotal cart, dengan validasi lengkap.
 * Pure: tidak menyentuh DB. Property 16 memvalidasi kontrak ini.
 */
export function applyVoucher(
  subtotalIdr: number,
  voucher: Voucher,
  now: Date,
): ApplyVoucherResult {
  if (subtotalIdr < 0) return { kind: "rejected", reason: "below_min_purchase" };
  if (now < voucher.startsAt) return { kind: "rejected", reason: "not_started" };
  if (now > voucher.endsAt) return { kind: "rejected", reason: "expired" };
  if (voucher.usageCount >= voucher.usageLimit) {
    return { kind: "rejected", reason: "usage_limit_reached" };
  }
  if (subtotalIdr < voucher.minPurchaseIdr) {
    return { kind: "rejected", reason: "below_min_purchase" };
  }

  let discount: number;
  if (voucher.discountType === "percent") {
    if (voucher.discountValue <= 0 || voucher.discountValue > 100) {
      return { kind: "rejected", reason: "invalid_discount_value" };
    }
    discount = Math.floor((subtotalIdr * voucher.discountValue) / 100);
    if (voucher.maxDiscountIdr != null && voucher.maxDiscountIdr >= 0) {
      discount = Math.min(discount, voucher.maxDiscountIdr);
    }
  } else {
    if (voucher.discountValue <= 0) {
      return { kind: "rejected", reason: "invalid_discount_value" };
    }
    discount = Math.floor(voucher.discountValue);
  }

  // Garansi: 0 <= discount <= subtotal (dipastikan oleh caller di Property 16).
  if (discount > subtotalIdr) discount = subtotalIdr;
  if (discount < 0) discount = 0;

  return { kind: "accepted", discountIdr: discount };
}
