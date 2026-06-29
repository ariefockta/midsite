import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function readEnv(path) {
  if (!existsSync(path)) return {};
  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index), line.slice(index + 1)];
      }),
  );
}

const rootEnv = readEnv(resolve(".env"));
const adminEnv = { ...rootEnv, ...readEnv(resolve("apps/admin/.env")) };
const storefrontEnv = { ...rootEnv, ...readEnv(resolve("apps/storefront/.env")) };
const postgrest = adminEnv.POSTGREST_URL || "http://localhost:5430";
const serviceKey = adminEnv.INSFORGE_SERVICE_KEY || storefrontEnv.INSFORGE_SERVICE_KEY;
const adminKey = adminEnv.MIDTRANS_SERVER_KEY;
const storefrontKey = storefrontEnv.MIDTRANS_SERVER_KEY;

if (!serviceKey || !adminKey || !storefrontKey) {
  throw new Error("INSFORGE_SERVICE_KEY dan MIDTRANS_SERVER_KEY lokal wajib tersedia");
}

const serviceHeaders = {
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
};

async function db(path, options = {}) {
  const response = await fetch(`${postgrest}${path}`, {
    ...options,
    headers: { ...serviceHeaders, ...(options.headers || {}) },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${options.method || "GET"} ${path}: ${response.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

function signature(body, key) {
  return createHash("sha512")
    .update(body.order_id + body.status_code + body.gross_amount + key)
    .digest("hex");
}

async function postWebhook(url, body) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const suffix = `${Date.now()}-${randomUUID().slice(0, 6)}`;
let tenant;
let subscriptionBefore;
let themeBefore;
let orderId;
let orderEventId;
let billingOrderId;
let billingTransactionId;

try {
  [tenant] = await db("/tenant?subdomain=eq.demo&select=id,subdomain&limit=1");
  assert(tenant, "Tenant demo tidak ditemukan");

  [subscriptionBefore] = await db(
    `/subscription?tenant_id=eq.${tenant.id}&select=*&limit=1`,
  );
  assert(subscriptionBefore, "Subscription tenant demo tidak ditemukan");

  const themeRows = await db(
    `/theme_settings?tenant_id=eq.${tenant.id}&select=id,content_json&limit=1`,
  );
  themeBefore = themeRows[0] || null;
  if (themeBefore) {
    await db(`/theme_settings?id=eq.${themeBefore.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        content_json: {
          ...(themeBefore.content_json || {}),
          emailPrefs: {
            ...(themeBefore.content_json?.emailPrefs || {}),
            emailOrderPaid: false,
          },
        },
      }),
    });
  }

  const invalidOrderWebhook = await postWebhook(
    "http://demo.localhost:3000/api/webhooks/midtrans",
    {
      order_id: `UAT-INVALID-${suffix}`,
      transaction_id: `UAT-INVALID-${suffix}`,
      transaction_status: "settlement",
      status_code: "200",
      gross_amount: "10000.00",
      signature_key: "invalid",
    },
  );
  assert(invalidOrderWebhook.status === 401, "Webhook order signature invalid harus 401");

  const orderRows = await db("/order", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      customer_email: "payment-uat@example.test",
      customer_name: "Payment UAT",
      customer_phone: "081234567890",
      status: "pending_payment",
      subtotal_idr: 25000,
      shipping_cost_idr: 0,
      total_idr: 25000,
      idempotency_key: `uat-order-${suffix}`,
    }),
  });
  orderId = orderRows[0].id;
  orderEventId = `UAT-ORDER-TX-${suffix}`;
  const orderPayload = {
    order_id: orderId,
    transaction_id: orderEventId,
    transaction_status: "settlement",
    fraud_status: "accept",
    payment_type: "bank_transfer",
    status_code: "200",
    gross_amount: "25000.00",
  };
  orderPayload.signature_key = signature(orderPayload, storefrontKey);

  const paidOrderResponse = await postWebhook(
    "http://demo.localhost:3000/api/webhooks/midtrans",
    orderPayload,
  );
  assert(paidOrderResponse.ok, `Webhook order valid gagal: ${paidOrderResponse.status}`);
  const duplicateOrderResponse = await postWebhook(
    "http://demo.localhost:3000/api/webhooks/midtrans",
    orderPayload,
  );
  assert(duplicateOrderResponse.ok, "Webhook order duplicate harus idempotent");

  const [paidOrder] = await db(`/order?id=eq.${orderId}&select=status`);
  const orderEvents = await db(
    `/webhook_event?external_event_id=eq.${encodeURIComponent(orderEventId)}&select=id,processing_status`,
  );
  assert(paidOrder?.status === "paid", "Order tidak berubah menjadi paid");
  assert(orderEvents.length === 1, "Webhook event order tergandakan");
  assert(orderEvents[0].processing_status === "processed", "Webhook order belum processed");

  const invalidBillingWebhook = await postWebhook(
    "http://localhost:3001/api/billing/webhook",
    {
      order_id: `UAT-BILLING-INVALID-${suffix}`,
      transaction_status: "settlement",
      status_code: "200",
      gross_amount: "99000.00",
      signature_key: "invalid",
    },
  );
  assert(invalidBillingWebhook.status === 401, "Webhook billing signature invalid harus 401");

  const [proPlan] = await db("/plan?code=eq.pro&select=code,price_idr&limit=1");
  assert(proPlan?.price_idr > 0, "Plan Pro tidak ditemukan");
  billingOrderId = `UAT-BILLING-${suffix}`;
  const billingRows = await db("/billing_transaction", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tenant_id: tenant.id,
      subscription_id: subscriptionBefore.id,
      external_order_id: billingOrderId,
      purpose: "upgrade",
      target_plan_code: "pro",
      amount_idr: proPlan.price_idr,
      status: "pending",
    }),
  });
  billingTransactionId = billingRows[0].id;

  const billingPayload = {
    order_id: billingOrderId,
    transaction_id: `UAT-BILLING-TX-${suffix}`,
    transaction_status: "settlement",
    fraud_status: "accept",
    payment_type: "bank_transfer",
    status_code: "200",
    gross_amount: `${proPlan.price_idr}.00`,
  };
  billingPayload.signature_key = signature(billingPayload, adminKey);

  const paidBillingResponse = await postWebhook(
    "http://localhost:3001/api/billing/webhook",
    billingPayload,
  );
  assert(paidBillingResponse.ok, `Webhook billing valid gagal: ${paidBillingResponse.status}`);
  const duplicateBillingResponse = await postWebhook(
    "http://localhost:3001/api/billing/webhook",
    billingPayload,
  );
  assert(duplicateBillingResponse.ok, "Webhook billing duplicate harus idempotent");

  const [subscriptionAfter] = await db(
    `/subscription?id=eq.${subscriptionBefore.id}&select=plan_code,status,current_period_start,current_period_end`,
  );
  const [billingAfter] = await db(
    `/billing_transaction?id=eq.${billingTransactionId}&select=status,provider_status`,
  );
  const billingInvoices = await db(
    `/invoice?billing_transaction_id=eq.${billingTransactionId}&select=id,status,amount_idr`,
  );

  assert(subscriptionAfter.plan_code === "pro", "Subscription tidak berubah ke Pro");
  assert(subscriptionAfter.status === "active", "Subscription tidak aktif");
  assert(billingAfter.status === "paid", "Billing transaction tidak paid");
  assert(billingInvoices.length === 1, "Invoice billing tergandakan atau tidak dibuat");
  assert(billingInvoices[0].status === "paid", "Invoice billing tidak paid");
  assert(billingInvoices[0].amount_idr === proPlan.price_idr, "Nominal invoice tidak sesuai");

  console.log(JSON.stringify({
    ok: true,
    order: {
      status: paidOrder.status,
      webhookEvents: orderEvents.length,
      duplicateSafe: true,
    },
    billing: {
      plan: subscriptionAfter.plan_code,
      status: subscriptionAfter.status,
      transactionStatus: billingAfter.status,
      invoices: billingInvoices.length,
      duplicateSafe: true,
    },
    invalidSignaturesRejected: true,
  }, null, 2));
} finally {
  if (billingTransactionId) {
    await db(`/invoice?billing_transaction_id=eq.${billingTransactionId}`, { method: "DELETE" }).catch(() => {});
    await db(`/billing_transaction?id=eq.${billingTransactionId}`, { method: "DELETE" }).catch(() => {});
  }
  if (subscriptionBefore) {
    await db(`/subscription?id=eq.${subscriptionBefore.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        plan_code: subscriptionBefore.plan_code,
        status: subscriptionBefore.status,
        current_period_start: subscriptionBefore.current_period_start,
        current_period_end: subscriptionBefore.current_period_end,
        midtrans_subscription_id: subscriptionBefore.midtrans_subscription_id,
        updated_at: subscriptionBefore.updated_at,
      }),
    }).catch(() => {});
  }
  if (orderEventId) {
    await db(`/webhook_event?external_event_id=eq.${encodeURIComponent(orderEventId)}`, { method: "DELETE" }).catch(() => {});
  }
  if (orderId) {
    await db(`/order?id=eq.${orderId}`, { method: "DELETE" }).catch(() => {});
  }
  if (themeBefore) {
    await db(`/theme_settings?id=eq.${themeBefore.id}`, {
      method: "PATCH",
      body: JSON.stringify({ content_json: themeBefore.content_json }),
    }).catch(() => {});
  }
}
