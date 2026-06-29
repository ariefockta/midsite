"use server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";

function svcHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    Prefer: "return=representation",
  };
}

export interface PaymentSyncResult {
  status: "paid" | "pending" | "failed";
  error?: string;
}

export async function syncPaymentStatus(
  orderId: string,
  tenantId: string,
): Promise<PaymentSyncResult> {
  if (!orderId || !tenantId) {
    return { status: "failed", error: "Parameter tidak lengkap" };
  }

  // Check payment status via Midtrans Status API
  const paymentStatus = await checkMidtransStatus(orderId);

  if (paymentStatus === "settlement" || paymentStatus === "capture") {
    // Payment confirmed — activate subscription
    await fetch(`${POSTGREST_URL}/subscription?tenant_id=eq.${tenantId}`, {
      method: "PATCH",
      headers: svcHeaders(),
      body: JSON.stringify({ status: "active" }),
    });
    return { status: "paid" };
  }

  if (paymentStatus === "pending") {
    return { status: "pending" };
  }

  // Failed states: deny, cancel, expire
  return { status: "failed", error: "Pembayaran ditolak atau kedaluwarsa" };
}

async function checkMidtransStatus(orderId: string): Promise<string> {
  if (!MIDTRANS_SERVER_KEY) {
    // Stub mode: assume paid
    return "settlement";
  }

  const baseUrl = MIDTRANS_IS_PRODUCTION
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";

  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");

  try {
    const res = await fetch(`${baseUrl}/${orderId}/status`, {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[midtrans] Status check failed: ${res.status}`);
      // If order not found yet (just created), treat as pending
      return "pending";
    }

    const data = (await res.json()) as { transaction_status: string };
    return data.transaction_status ?? "pending";
  } catch (e) {
    console.error("[midtrans] Status check error:", e);
    return "pending";
  }
}
