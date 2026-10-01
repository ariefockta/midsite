import { randomUUID } from "node:crypto";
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

const postgrest = adminEnv.POSTGREST_URL || "http://localhost:5430";
const serviceKey = adminEnv.INSFORGE_SERVICE_KEY;
const midtransKey = adminEnv.MIDTRANS_SERVER_KEY;
const midtransProduction = adminEnv.MIDTRANS_IS_PRODUCTION === "true";
const adminOrigin = adminEnv.ADMIN_PUBLIC_ORIGIN || "http://localhost:3001";

if (!serviceKey) throw new Error("INSFORGE_SERVICE_KEY belum tersedia di .env");
if (!midtransKey) throw new Error("MIDTRANS_SERVER_KEY belum tersedia di .env");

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

async function createSnapTransaction({ orderId, amount, email, planCode, planName }) {
  const baseUrl = midtransProduction
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const auth = Buffer.from(`${midtransKey}:`).toString("base64");
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: orderId,
        gross_amount: amount,
      },
      customer_details: {
        first_name: "Merchant Test",
        email,
        phone: "081234567890",
      },
      item_details: [
        {
          id: planCode,
          name: `Midsite ${planName}`,
          price: amount,
          quantity: 1,
        },
      ],
      credit_card: {
        secure: true,
        save_card: true,
      },
      callbacks: {
        finish: `${adminOrigin}/billing/success?order_id=${encodeURIComponent(orderId)}`,
      },
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Midtrans Snap gagal (${response.status}): ${payload?.error_messages?.join("; ") || "unknown error"}`);
  }
  return payload;
}

const suffix = `${Date.now()}-${randomUUID().slice(0, 6)}`;
const subdomain = `midtest-${suffix}`.slice(0, 20);
const email = `merchant.${suffix}@example.test`;
const planCode = process.argv[2] || "pro";

const planRows = await db(`/plan?code=eq.${encodeURIComponent(planCode)}&select=code,price_idr&limit=1`);
const plan = planRows[0];
if (!plan || plan.price_idr <= 0) throw new Error(`Plan berbayar tidak ditemukan: ${planCode}`);

const tenantRows = await db("/tenant", {
  method: "POST",
  headers: { Prefer: "return=representation" },
  body: JSON.stringify({
    subdomain,
    name: `Merchant Test Midsite ${suffix}`,
  }),
});
const tenant = tenantRows[0];

const userId = randomUUID();
await db("/user_membership", {
  method: "POST",
  body: JSON.stringify({
    tenant_id: tenant.id,
    user_id: userId,
    role: "owner",
    status: "active",
    display_name: "Merchant Test Midsite",
    email,
    phone: "081234567890",
  }),
});

const subscriptionRows = await db("/subscription", {
  method: "POST",
  headers: { Prefer: "return=representation" },
  body: JSON.stringify({
    tenant_id: tenant.id,
    plan_code: plan.code,
    status: "pending_payment",
  }),
});
const subscription = subscriptionRows[0];

const orderId = `MID-ONBOARDING-${Date.now()}-${randomUUID().slice(0, 8)}`;
const billingRows = await db("/billing_transaction", {
  method: "POST",
  headers: { Prefer: "return=representation" },
  body: JSON.stringify({
    tenant_id: tenant.id,
    subscription_id: subscription.id,
    external_order_id: orderId,
    purpose: "onboarding",
    target_plan_code: plan.code,
    amount_idr: plan.price_idr,
    status: "pending",
  }),
});
const billingTransaction = billingRows[0];

try {
  const snap = await createSnapTransaction({
    orderId,
    amount: plan.price_idr,
    email,
    planCode: plan.code,
    planName: plan.code === "business" ? "Business" : "Pro",
  });

  await db(`/billing_transaction?id=eq.${billingTransaction.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      checkout_token: snap.token,
      checkout_url: snap.redirect_url,
      updated_at: new Date().toISOString(),
    }),
  });

  console.log(JSON.stringify({
    ok: true,
    environment: midtransProduction ? "production" : "sandbox",
    tenant: {
      id: tenant.id,
      name: tenant.name,
      subdomain,
      ownerEmail: email,
    },
    subscription: {
      id: subscription.id,
      plan: plan.code,
      status: "pending_payment",
      amountIdr: plan.price_idr,
    },
    billing: {
      transactionId: billingTransaction.id,
      orderId,
      checkoutUrl: snap.redirect_url,
    },
    nextStep: "Buka checkoutUrl untuk mengambil screenshot Midtrans Snap dan melakukan pembayaran test.",
  }, null, 2));
} catch (error) {
  await db(`/billing_transaction?id=eq.${billingTransaction.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "failed",
      provider_status: "snap_create_failed",
      raw_payload: { message: error instanceof Error ? error.message : "unknown" },
      updated_at: new Date().toISOString(),
    }),
  }).catch(() => {});
  throw error;
}
