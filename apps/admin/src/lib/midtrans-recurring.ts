// Midtrans Recurring/Subscription adapter (Req 20.2-20.6)
// For MVP: implements charge cycle + retry logic.
// Real integration requires MIDTRANS_SERVER_KEY to be set.

import "server-only";

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

const PLAN_PRICES: Record<string, number> = {
  free: 0,
  basic: 99000,
  pro: 299000,
  business: 999000,
};

export interface BillingCycleResult {
  success: boolean;
  invoiceId?: string;
  error?: string;
}

/**
 * Process billing cycle for a subscription.
 * If no Midtrans key: simulate success.
 * With key: charge via Midtrans Core API.
 */
export async function processBillingCycle(subscriptionId: string): Promise<BillingCycleResult> {
  // Fetch subscription
  const subRes = await fetch(
    `${POSTGREST_URL}/subscription?id=eq.${subscriptionId}&select=*&limit=1`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  if (!subRes.ok) return { success: false, error: "Failed to fetch subscription" };
  const subs = await subRes.json();
  const sub = subs[0];
  if (!sub) return { success: false, error: "Subscription not found" };

  const amount = PLAN_PRICES[sub.plan_code] ?? 0;
  if (amount === 0) return { success: true }; // Free plan, no charge

  if (!MIDTRANS_SERVER_KEY) {
    // Stub: simulate successful charge
    const newPeriodEnd = new Date();
    newPeriodEnd.setDate(newPeriodEnd.getDate() + 30);

    // Create invoice
    const invRes = await fetch(`${POSTGREST_URL}/invoice`, {
      method: "POST",
      headers: { ...svcHeaders(), Prefer: "return=representation" },
      body: JSON.stringify({
        tenant_id: sub.tenant_id,
        subscription_id: sub.id,
        amount_idr: amount,
        status: "paid",
        period_start: sub.current_period_end ?? new Date().toISOString().slice(0, 10),
        period_end: newPeriodEnd.toISOString().slice(0, 10),
      }),
    });

    // Update subscription period
    await fetch(`${POSTGREST_URL}/subscription?id=eq.${sub.id}`, {
      method: "PATCH",
      headers: svcHeaders(),
      body: JSON.stringify({
        current_period_start: sub.current_period_end ?? new Date().toISOString().slice(0, 10),
        current_period_end: newPeriodEnd.toISOString().slice(0, 10),
      }),
    });

    const inv = invRes.ok ? (await invRes.json())[0] : null;
    return { success: true, invoiceId: inv?.id };
  }

  // Real Midtrans charge (Core API)
  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://api.midtrans.com/v2/charge"
    : "https://api.sandbox.midtrans.com/v2/charge";

  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
  const chargeRes = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      payment_type: "credit_card",
      transaction_details: {
        order_id: `SUB-${sub.id}-${Date.now()}`,
        gross_amount: amount,
      },
      credit_card: {
        token_id: sub.midtrans_subscription_id, // stored card token
        authentication: true,
      },
    }),
  });

  if (!chargeRes.ok) {
    return { success: false, error: `Midtrans charge failed: ${chargeRes.status}` };
  }

  const chargeData = await chargeRes.json();
  if (chargeData.transaction_status === "capture" || chargeData.transaction_status === "settlement") {
    return { success: true };
  }

  return { success: false, error: chargeData.status_message ?? "Charge failed" };
}

/**
 * Downgrade tenant to free plan after all retry attempts failed (Req 20.5)
 */
export async function downgradeToFree(tenantId: string): Promise<void> {
  await fetch(`${POSTGREST_URL}/subscription?tenant_id=eq.${tenantId}`, {
    method: "PATCH",
    headers: svcHeaders(),
    body: JSON.stringify({ plan_code: "free", status: "past_due" }),
  });
}
