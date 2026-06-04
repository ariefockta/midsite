"use server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";

export interface ReinitiateResult {
  ok: boolean;
  token?: string | null;
  redirectUrl?: string | null;
  error?: string;
}

export async function reinitiatePaymentAction(orderId: string): Promise<ReinitiateResult> {
  // Fetch order to get total and customer info
  const res = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&select=id,total_idr,customer_email,customer_name,status,payment_provider_token,payment_provider_url&limit=1`,
    { cache: "no-store" },
  );
  if (!res.ok) return { ok: false, error: "Order tidak ditemukan" };
  const [order] = await res.json();
  if (!order) return { ok: false, error: "Order tidak ditemukan" };
  if (order.status !== "pending_payment") return { ok: false, error: "Order sudah tidak bisa dibayar" };

  // If token already exists, return it
  if (order.payment_provider_token && !order.payment_provider_token.startsWith("STUB-")) {
    return { ok: true, token: order.payment_provider_token, redirectUrl: order.payment_provider_url };
  }

  // Re-initiate Midtrans Snap
  if (!MIDTRANS_SERVER_KEY) {
    return { ok: true, token: null, redirectUrl: `/payment/stub?order_id=${orderId}` };
  }

  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
  const snapRes = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: order.total_idr },
      customer_details: { email: order.customer_email, first_name: order.customer_name },
      callbacks: {
        finish: `${process.env.STOREFRONT_URL ?? "http://localhost:3000"}/payment/success?order_id=${orderId}`,
      },
    }),
  });

  if (!snapRes.ok) {
    console.error(`[reinitiate] Midtrans Snap failed: ${snapRes.status}`);
    return { ok: true, token: null, redirectUrl: `/payment/stub?order_id=${orderId}` };
  }

  const data = (await snapRes.json()) as { token: string; redirect_url: string };

  // Persist token
  await fetch(`${POSTGREST_URL}/order?id=eq.${orderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      payment_provider_token: data.token,
      payment_provider_url: data.redirect_url,
    }),
  });

  return { ok: true, token: data.token, redirectUrl: data.redirect_url };
}
