import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { getPlanById, normalizePlanId } from "@midsite/shared/plans";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";

export type BillingPurpose = "onboarding" | "upgrade" | "renewal";

function headers(prefer?: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

export function normalizePlanCode(code: string): string {
  return normalizePlanId(code);
}

export function getBillablePlan(code: string) {
  const normalized = normalizePlanCode(code);
  const plan = getPlanById(normalized);
  if (!["starter", "pro", "business"].includes(normalized)) {
    throw new Error("Paket tidak valid");
  }
  return { code: normalized, plan };
}

export async function createBillingCheckout(input: {
  tenantId: string;
  subscriptionId?: string | null;
  planCode: string;
  purpose: BillingPurpose;
  customerEmail: string;
  finishUrl: string;
}): Promise<{ orderId: string; paymentUrl: string }> {
  const { code, plan } = getBillablePlan(input.planCode);
  if (plan.priceIdr <= 0) throw new Error("Paket gratis tidak memerlukan pembayaran");
  if (!MIDTRANS_SERVER_KEY) {
    throw new Error("Midtrans belum dikonfigurasi. Paket berbayar tidak dapat diaktifkan.");
  }

  const orderId = `MID-${input.purpose.toUpperCase()}-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const txRes = await fetch(`${POSTGREST_URL}/billing_transaction`, {
    method: "POST",
    headers: headers("return=representation"),
    body: JSON.stringify({
      tenant_id: input.tenantId,
      subscription_id: input.subscriptionId ?? null,
      external_order_id: orderId,
      purpose: input.purpose,
      target_plan_code: code,
      amount_idr: plan.priceIdr,
      status: "pending",
    }),
  });
  if (!txRes.ok) throw new Error(`Gagal mencatat transaksi billing: ${await txRes.text()}`);

  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
  const snapRes = await fetch(baseUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Basic ${auth}` },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: plan.priceIdr },
      customer_details: { email: input.customerEmail },
      item_details: [{ id: code, name: `Midsite ${plan.name}`, price: plan.priceIdr, quantity: 1 }],
      credit_card: { secure: true, save_card: true },
      callbacks: { finish: `${input.finishUrl}?order_id=${encodeURIComponent(orderId)}` },
    }),
  });

  if (!snapRes.ok) {
    await updateBillingTransaction(orderId, { status: "failed", provider_status: `snap_http_${snapRes.status}` });
    throw new Error("Midtrans menolak pembuatan transaksi. Paket belum diubah.");
  }
  const snap = await snapRes.json() as { token: string; redirect_url: string };
  await updateBillingTransaction(orderId, { checkout_token: snap.token, checkout_url: snap.redirect_url });
  return { orderId, paymentUrl: snap.redirect_url };
}

export async function verifyMidtransStatus(orderId: string) {
  if (!MIDTRANS_SERVER_KEY) throw new Error("Midtrans belum dikonfigurasi");
  const baseUrl = MIDTRANS_IS_PRODUCTION ? "https://api.midtrans.com/v2" : "https://api.sandbox.midtrans.com/v2";
  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
  const res = await fetch(`${baseUrl}/${encodeURIComponent(orderId)}/status`, {
    headers: { Accept: "application/json", Authorization: `Basic ${auth}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Status pembayaran tidak tersedia (${res.status})`);
  return res.json() as Promise<{
    order_id: string;
    transaction_id?: string;
    transaction_status: string;
    fraud_status?: string;
    payment_type?: string;
    gross_amount: string;
  }>;
}

export function verifyMidtransSignature(body: {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}): boolean {
  if (!MIDTRANS_SERVER_KEY) return false;
  const expected = createHash("sha512")
    .update(body.order_id + body.status_code + body.gross_amount + MIDTRANS_SERVER_KEY)
    .digest("hex");
  return expected === body.signature_key;
}

export async function settleBillingTransaction(orderId: string, payload: Record<string, unknown>) {
  const txRes = await fetch(
    `${POSTGREST_URL}/billing_transaction?external_order_id=eq.${encodeURIComponent(orderId)}&select=*&limit=1`,
    { headers: headers(), cache: "no-store" },
  );
  if (!txRes.ok) throw new Error("Transaksi billing tidak ditemukan");
  const tx = (await txRes.json())[0];
  if (!tx) throw new Error("Transaksi billing tidak ditemukan");
  if (tx.status === "paid") return tx;

  const grossAmount = Math.round(Number(payload.gross_amount));
  if (!Number.isFinite(grossAmount) || grossAmount !== tx.amount_idr) {
    await updateBillingTransaction(orderId, { status: "failed", provider_status: "amount_mismatch", raw_payload: payload });
    throw new Error("Nominal pembayaran tidak sesuai");
  }

  const transactionStatus = String(payload.transaction_status ?? "");
  const fraudStatus = String(payload.fraud_status ?? "accept");
  if (!["capture", "settlement"].includes(transactionStatus) || fraudStatus !== "accept") {
    return tx;
  }

  const periodStart = new Date();
  const periodEnd = new Date(periodStart);
  periodEnd.setDate(periodEnd.getDate() + 30);
  const subRes = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tx.tenant_id)}`,
    {
      method: "PATCH",
      headers: headers("return=representation"),
      body: JSON.stringify({
        plan_code: tx.target_plan_code,
        status: "active",
        current_period_start: periodStart.toISOString().slice(0, 10),
        current_period_end: periodEnd.toISOString().slice(0, 10),
        ...(payload.saved_token_id ? { midtrans_subscription_id: payload.saved_token_id } : {}),
        updated_at: new Date().toISOString(),
      }),
    },
  );
  if (!subRes.ok) throw new Error(`Gagal mengaktifkan subscription: ${await subRes.text()}`);
  const subscription = (await subRes.json())[0];

  const paidAt = new Date().toISOString();
  await updateBillingTransaction(orderId, {
    status: "paid",
    subscription_id: subscription?.id ?? tx.subscription_id,
    provider_transaction_id: payload.transaction_id ?? null,
    provider_payment_type: payload.payment_type ?? null,
    provider_status: transactionStatus,
    paid_at: paidAt,
    raw_payload: payload,
  });

  const invoiceNumber = `INV-${periodStart.toISOString().slice(0, 10).replaceAll("-", "")}-${orderId.slice(-8).toUpperCase()}`;
  await fetch(`${POSTGREST_URL}/invoice`, {
    method: "POST",
    headers: headers("resolution=ignore-duplicates"),
    body: JSON.stringify({
      tenant_id: tx.tenant_id,
      subscription_id: subscription?.id ?? tx.subscription_id,
      billing_transaction_id: tx.id,
      invoice_number: invoiceNumber,
      amount_idr: tx.amount_idr,
      status: "paid",
      period_start: periodStart.toISOString().slice(0, 10),
      period_end: periodEnd.toISOString().slice(0, 10),
      paid_at: paidAt,
    }),
  });
  return { ...tx, status: "paid" };
}

export async function updateBillingTransaction(orderId: string, patch: Record<string, unknown>) {
  await fetch(`${POSTGREST_URL}/billing_transaction?external_order_id=eq.${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
}
