"use server";

import { revalidatePath } from "next/cache";
import { clearCart, readCart } from "@/lib/cart-store";
import { createOrderAndInitPayment } from "@/lib/checkout";

export interface CheckoutActionResult {
  ok: boolean;
  orderId?: string;
  paymentToken?: string | null;
  paymentRedirectUrl?: string | null;
  error?: string;
}

export async function checkoutAction(formData: FormData): Promise<CheckoutActionResult> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const customerEmail = String(formData.get("customer_email") ?? "").trim();
  const customerName = String(formData.get("customer_name") ?? "").trim();
  const shippingCostIdr = Number(formData.get("shipping_cost_idr") ?? "15000");
  const idempotencyKey = String(formData.get("idempotency_key") ?? "") || undefined;

  if (!tenantId || !customerEmail || !customerName) {
    return { ok: false, error: "Email, nama, dan tenant wajib diisi" };
  }

  const cart = await readCart(tenantId);
  if (cart.items.length === 0) return { ok: false, error: "Keranjang kosong" };

  try {
    const result = await createOrderAndInitPayment({
      tenantId,
      customerEmail,
      customerName,
      items: cart.items.map((i) => ({
        variantId: i.variantId,
        sku: i.sku,
        productTitle: i.productTitle,
        variantTitle: i.variantTitle,
        quantity: i.quantity,
        unitPriceIdr: i.unitPriceIdr,
      })),
      shippingCostIdr: Number.isFinite(shippingCostIdr) ? shippingCostIdr : 15000,
      idempotencyKey,
    });

    await clearCart(tenantId);
    revalidatePath("/cart");

    // Return token + URL to client for Snap.js popup or redirect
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
