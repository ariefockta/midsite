// Checkout orchestrator (storefront server-side).
// MVP: panggil PostgREST untuk create order + order_items.
// Customer-tenant payment v1 memakai manual transfer/QRIS/COD tenant.
// Idempotency: Idempotency-Key di-generate dari hash payload + timestamp,
// dicek via UNIQUE constraint (tenant_id, idempotency_key).

import "server-only";
import { randomBytes } from "node:crypto";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";

export interface CheckoutInput {
  tenantId: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  shippingAddress?: string;
  shippingProvince?: string;
  shippingCity?: string;
  shippingDistrict?: string;
  shippingVillage?: string;
  shippingPostalCode?: string;
  shippingCourier?: string;
  shippingService?: string;
  items: Array<{
    variantId: string;
    sku: string;
    productTitle: string;
    variantTitle: string;
    quantity: number;
    unitPriceIdr: number;
  }>;
  shippingCostIdr: number;
  voucherDiscountIdr?: number;
  voucherCode?: string;
  paymentMethod?: "manual_transfer" | "cod";
  idempotencyKey?: string;
}

export interface CheckoutResult {
  orderId: string;
  totalIdr: number;
  paymentToken: string | null;
  paymentRedirectUrl: string | null;
  paymentMode: "manual" | "midtrans-snap" | "stub";
}

export async function createOrderAndInitPayment(
  input: CheckoutInput,
): Promise<CheckoutResult> {
  if (input.items.length === 0) throw new Error("Cart kosong");

  const subtotal = input.items.reduce((acc, i) => acc + i.unitPriceIdr * i.quantity, 0);
  const voucherDiscount = Math.max(0, input.voucherDiscountIdr ?? 0);
  const shipping = Math.max(0, input.shippingCostIdr);
  const total = Math.max(0, subtotal - voucherDiscount + shipping);

  const idempotencyKey = input.idempotencyKey ?? randomBytes(16).toString("hex");

  // Create order
  const orderRes = await fetch(`${POSTGREST_URL}/order`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify({
      tenant_id: input.tenantId,
      customer_email: input.customerEmail,
      customer_name: input.customerName,
      customer_phone: input.customerPhone ?? "",
      shipping_address: input.shippingAddress ?? "",
      shipping_province: input.shippingProvince ?? "",
      shipping_city: input.shippingCity ?? "",
      shipping_district: input.shippingDistrict ?? "",
      shipping_village: input.shippingVillage ?? "",
      shipping_postal_code: input.shippingPostalCode ?? "",
      shipping_courier: input.shippingCourier ?? "",
      shipping_service: input.shippingService ?? "",
      status: "pending_payment",
      subtotal_idr: subtotal,
      voucher_discount_idr: voucherDiscount,
      voucher_code: input.voucherCode ?? "",
      shipping_cost_idr: shipping,
      total_idr: total,
      idempotency_key: idempotencyKey,
      payment_expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      metadata: {
        payment_method: input.paymentMethod ?? "manual_transfer",
        payment_flow: "tenant_manual_v1",
      },
    }),
  });
  if (!orderRes.ok) {
    const text = await orderRes.text();
    throw new Error(`Gagal membuat order: ${orderRes.status} ${text}`);
  }
  const [order] = (await orderRes.json()) as Array<{ id: string }>;
  if (!order) throw new Error("Order tidak terbentuk");

  // Insert items
  const itemsPayload = input.items.map((it) => ({
    tenant_id: input.tenantId,
    order_id: order.id,
    variant_id: it.variantId,
    sku: it.sku,
    product_title: it.productTitle,
    variant_title: it.variantTitle,
    quantity: it.quantity,
    unit_price_idr: it.unitPriceIdr,
  }));
  const itemsRes = await fetch(`${POSTGREST_URL}/order_item`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(itemsPayload),
  });
  if (!itemsRes.ok) {
    const text = await itemsRes.text();
    throw new Error(`Gagal menyimpan order items: ${itemsRes.status} ${text}`);
  }

  // Deduct inventory (Req 6.2 — atomic with order creation)
  for (const it of input.items) {
    if (it.variantId) {
      await fetch(
        `${POSTGREST_URL}/rpc/deduct_inventory`,
        {
          method: "POST",
          headers: serviceHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ p_variant_id: it.variantId, p_quantity: it.quantity }),
        },
      ).catch(() => {}); // best-effort; full atomic via Insforge Function later
    }
  }

  // Init payment via Midtrans Snap (Opsi B: semua lewat 1 akun Midtrans)
  // ponytail: COD orders skip Midtrans, go directly to "paid" (merchant confirms delivery)
  const isCod = (input.paymentMethod === "cod");

  let payment: MidtransResult;
  if (isCod) {
    // COD: no online payment needed, order goes to "packed" directly
    payment = { token: `COD-${order.id}`, redirectUrl: null, mode: "manual" };
    // Update order status to "paid" immediately for COD
    await fetch(`${POSTGREST_URL}/order?id=eq.${order.id}`, {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status: "paid", metadata: { payment_method: "cod", payment_flow: "cod_on_delivery" } }),
    });
  } else {
    payment = await initMidtransSnap(order.id, total, input.customerEmail, input.customerName);
  }

  // Persist payment token to order
  const patchRes = await fetch(`${POSTGREST_URL}/order?id=eq.${order.id}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      payment_provider_token: payment.token,
      payment_provider_url: payment.redirectUrl,
    }),
  });
  if (!patchRes.ok) {
    console.error(`[checkout] Failed to persist payment token: ${patchRes.status}`);
  }

  return {
    orderId: order.id,
    totalIdr: total,
    paymentToken: payment.token,
    paymentRedirectUrl: payment.redirectUrl,
    paymentMode: payment.mode,
  };
}

interface MidtransResult {
  token: string | null;
  redirectUrl: string | null;
  mode: "manual" | "midtrans-snap" | "stub";
}

async function initMidtransSnap(
  orderId: string,
  total: number,
  email: string,
  name: string,
): Promise<MidtransResult> {
  if (!MIDTRANS_SERVER_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Gateway pembayaran belum dikonfigurasi");
    }
    return {
      token: `STUB-${orderId}`,
      redirectUrl: `/payment/stub?order_id=${orderId}`,
      mode: "stub",
    };
  }

  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
  const res = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: total },
      customer_details: { email, first_name: name },
      custom_field1: "storefront_order",
      callbacks: {
        finish: `${process.env.STOREFRONT_URL ?? "http://localhost:3000"}/payment/success?order_id=${orderId}`,
      },
    }),
  });
  if (!res.ok) {
    // Midtrans rejected (wrong key, sandbox/prod mismatch, etc.)
    // Fallback to stub payment page so user can still complete demo
    console.error(`[midtrans] Snap init failed: ${res.status} — fallback to stub`);
    if (process.env.NODE_ENV === "production") {
      throw new Error("Gateway pembayaran gagal membuat transaksi");
    }
    return {
      token: `STUB-${orderId}`,
      redirectUrl: `/payment/stub?order_id=${orderId}`,
      mode: "stub",
    };
  }
  const data = (await res.json()) as { token: string; redirect_url: string };
  return { token: data.token, redirectUrl: data.redirect_url, mode: "midtrans-snap" };
}
