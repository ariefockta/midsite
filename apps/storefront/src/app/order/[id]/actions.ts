"use server";

import { revalidatePath } from "next/cache";
import { getCustomerSession } from "@/lib/customer-session";
import { hasOrderAccess } from "@/lib/order-access";
import { serviceHeaders } from "@/lib/postgrest-service";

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
  const cookieAccess = await hasOrderAccess(orderId);
  const session = cookieAccess ? null : await getCustomerSession();
  if (!cookieAccess && !session) return { ok: false, error: "Akses order tidak valid" };
  const response = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&select=id,tenant_id,total_idr,customer_email,customer_name,status,payment_provider_token,payment_provider_url&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return { ok: false, error: "Order tidak ditemukan" };
  const [order] = await response.json();
  if (!order || order.status !== "pending_payment") return { ok: false, error: "Order sudah tidak bisa dibayar" };
  if (!cookieAccess && session && (
    order.customer_email?.toLowerCase() !== session.email.toLowerCase()
    || order.tenant_id !== session.tenantId
  )) return { ok: false, error: "Akses order tidak valid" };
  if (order.payment_provider_token && !order.payment_provider_token.startsWith("STUB-")) {
    return { ok: true, token: order.payment_provider_token, redirectUrl: order.payment_provider_url };
  }
  if (!MIDTRANS_SERVER_KEY) {
    return process.env.NODE_ENV === "production"
      ? { ok: false, error: "Pembayaran sedang tidak tersedia. Hubungi merchant." }
      : { ok: true, token: null, redirectUrl: `/payment/stub?order_id=${orderId}` };
  }

  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const snapResponse = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64")}`,
    },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: order.total_idr },
      customer_details: { email: order.customer_email, first_name: order.customer_name },
      callbacks: { finish: `${process.env.STOREFRONT_URL ?? "http://localhost:3000"}/payment/success?order_id=${orderId}` },
    }),
  });
  if (!snapResponse.ok) {
    return process.env.NODE_ENV === "production"
      ? { ok: false, error: "Gateway pembayaran gagal merespons. Coba beberapa saat lagi." }
      : { ok: true, token: null, redirectUrl: `/payment/stub?order_id=${orderId}` };
  }
  const data = await snapResponse.json() as { token: string; redirect_url: string };
  await fetch(`${POSTGREST_URL}/order?id=eq.${orderId}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ payment_provider_token: data.token, payment_provider_url: data.redirect_url }),
  });
  return { ok: true, token: data.token, redirectUrl: data.redirect_url };
}

export async function requestReturnAction(formData: FormData): Promise<void> {
  const session = await getCustomerSession();
  if (!session) return;
  const orderId = String(formData.get("order_id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();
  if (!orderId || !reason || details.length < 10) return;

  const orderResponse = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${session.tenantId}&customer_email=eq.${encodeURIComponent(session.email)}&status=eq.delivered&select=id&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!orderResponse.ok || (await orderResponse.json()).length === 0) return;

  await fetch(`${POSTGREST_URL}/return_request`, {
    method: "POST",
    headers: { ...serviceHeaders({ "Content-Type": "application/json" }), Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({
      tenant_id: session.tenantId,
      order_id: orderId,
      customer_id: session.id,
      reason,
      details,
      status: "requested",
    }),
  });
  revalidatePath(`/order/${orderId}`);
  revalidatePath("/account/orders");
}
