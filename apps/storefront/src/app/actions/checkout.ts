"use server";

import { revalidatePath } from "next/cache";
import { clearCart, readCart } from "@/lib/cart-store";
import { createOrderAndInitPayment } from "@/lib/checkout";
import { applyVoucher, type Voucher } from "@midsite/domain";
import { getTenantFromHeaders } from "@/lib/tenant";
import { grantOrderAccess } from "@/lib/order-access";
import { serviceHeaders } from "@/lib/postgrest-service";
import {
  cartSubtotalIdr,
  cartTotalWeightGram,
  resolveCartItems,
  toShippingItems,
} from "@/lib/cart-pricing";
import { getShippingRates, getTenantShippingOriginPostalCode } from "@/lib/shipping";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function validateVoucher(tenantId: string, code: string, subtotalIdr: number): Promise<{ id: string; discount: number; usageCount: number } | null> {
  if (!code) return null;
  const res = await fetch(
    `${POSTGREST_URL}/voucher?tenant_id=eq.${encodeURIComponent(tenantId)}&code=eq.${encodeURIComponent(code.toUpperCase())}&select=*&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  const row = rows[0];
  if (!row) return null;
  const voucher: Voucher = {
    code: row.code,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minPurchaseIdr: row.min_purchase_idr ?? 0,
    maxDiscountIdr: row.max_discount_idr,
    startsAt: new Date(row.starts_at),
    endsAt: new Date(row.ends_at),
    usageLimit: row.usage_limit,
    usageCount: row.usage_count,
  };
  const result = applyVoucher(subtotalIdr, voucher, new Date());
  return result.kind === "accepted" ? { id: row.id, discount: result.discountIdr, usageCount: row.usage_count } : null;
}

export interface CheckoutActionResult {
  ok: boolean;
  orderId?: string;
  paymentToken?: string | null;
  paymentRedirectUrl?: string | null;
  error?: string;
}

export async function checkoutAction(formData: FormData): Promise<CheckoutActionResult> {
  const { tenantId } = await getTenantFromHeaders();
  const customerEmail = String(formData.get("customer_email") ?? "").trim();
  const customerName = String(formData.get("customer_name") ?? "").trim();
  const customerPhone = String(formData.get("phone") ?? "").trim().replace(/[^\d+]/g, "");
  const shippingAddress = String(formData.get("address") ?? "").trim();
  const shippingProvince = String(formData.get("province") ?? "").trim();
  const shippingCity = String(formData.get("city") ?? "").trim();
  const shippingDistrict = String(formData.get("district") ?? "").trim();
  const shippingVillage = String(formData.get("village") ?? "").trim();
  const shippingPostalCode = String(formData.get("postal_code") ?? "").trim();
  const shippingCourierCode = String(formData.get("shipping_courier") ?? "").trim();
  const shippingServiceCode = String(formData.get("shipping_service") ?? "").trim();
  const paymentMethodRaw = String(formData.get("payment_method") ?? "manual_transfer");
  const paymentMethod = paymentMethodRaw === "cod" ? "cod" : "manual_transfer";
  const idempotencyKey = String(formData.get("idempotency_key") ?? "") || undefined;
  const voucherCode = String(formData.get("voucher_code") ?? "").trim().toUpperCase();

  if (
    !tenantId ||
    !customerEmail ||
    !customerName ||
    !customerPhone ||
    !shippingAddress ||
    !shippingProvince ||
    !shippingCity ||
    !shippingDistrict ||
    !shippingVillage ||
    !/^\d{5}$/.test(shippingPostalCode)
  ) {
    return { ok: false, error: "Data pembeli dan alamat pengiriman wajib lengkap" };
  }

  const cart = await readCart(tenantId);
  if (cart.items.length === 0) return { ok: false, error: "Keranjang kosong" };
  const resolvedItems = await resolveCartItems(tenantId, cart);
  if (resolvedItems.length !== cart.items.length) {
    return { ok: false, error: "Sebagian produk di keranjang sudah tidak tersedia" };
  }
  const subtotalIdr = cartSubtotalIdr(resolvedItems);
  const validatedVoucher = await validateVoucher(tenantId, voucherCode, subtotalIdr);
  const voucherDiscountIdr = validatedVoucher?.discount ?? 0;

  const originPostalCode = await getTenantShippingOriginPostalCode(tenantId);
  const availableRates = await getShippingRates(
    shippingPostalCode,
    cartTotalWeightGram(resolvedItems),
    originPostalCode,
    toShippingItems(resolvedItems),
  );
  const selectedRate = availableRates.find(
    (rate) =>
      rate.courierCode === shippingCourierCode &&
      rate.serviceCode === shippingServiceCode,
  );
  if (!selectedRate) {
    return { ok: false, error: "Pilihan kurir tidak valid. Silakan pilih ulang ongkir." };
  }

  try {
    const result = await createOrderAndInitPayment({
      tenantId,
      customerEmail,
      customerName,
      customerPhone,
      shippingAddress,
      shippingProvince,
      shippingCity,
      shippingDistrict,
      shippingVillage,
      shippingPostalCode,
      shippingCourier: selectedRate.courierName,
      shippingService: selectedRate.serviceName,
      items: resolvedItems.map((i) => ({
        variantId: i.variantId,
        sku: i.sku,
        productTitle: i.productTitle,
        variantTitle: i.variantTitle,
        quantity: i.quantity,
        unitPriceIdr: i.unitPriceIdr,
      })),
      shippingCostIdr: selectedRate.priceIdr,
      voucherDiscountIdr,
      voucherCode: validatedVoucher ? voucherCode : "",
      paymentMethod,
      idempotencyKey,
    });

    if (validatedVoucher) {
      await fetch(
        `${POSTGREST_URL}/voucher?id=eq.${encodeURIComponent(validatedVoucher.id)}&tenant_id=eq.${encodeURIComponent(tenantId)}&usage_count=eq.${validatedVoucher.usageCount}`,
        {
          method: "PATCH",
          headers: serviceHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ usage_count: validatedVoucher.usageCount + 1 }),
        },
      );
    }
    await grantOrderAccess(result.orderId);

    await clearCart(tenantId);
    revalidatePath("/cart");

    // Return token + URL when an online provider exists; manual payment has no redirect URL.
    return {
      ok: true,
      orderId: result.orderId,
      paymentToken: result.paymentToken,
      paymentRedirectUrl: result.paymentRedirectUrl,
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Gagal memproses checkout",
    };
  }
}
