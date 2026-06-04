// Check transaction status via Midtrans API
// Used as fallback when webhook can't reach localhost
import "server-only";

const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === "true";
const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

const BASE_URL = MIDTRANS_IS_PRODUCTION
  ? "https://api.midtrans.com/v2"
  : "https://api.sandbox.midtrans.com/v2";

interface MidtransStatusResponse {
  transaction_status: string;
  fraud_status?: string;
  order_id: string;
  status_code: string;
}

/**
 * Check and sync payment status from Midtrans.
 * Call this when user returns from payment page.
 * Updates order in DB if paid/cancelled.
 */
export async function syncPaymentStatus(orderId: string): Promise<string | null> {
  if (!MIDTRANS_SERVER_KEY) return null;

  // First check current order status — skip if already updated
  const orderRes = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&select=status&limit=1`,
    { cache: "no-store" },
  );
  if (!orderRes.ok) return null;
  const [order] = await orderRes.json();
  if (!order || order.status !== "pending_payment") return order?.status ?? null;

  // Query Midtrans for transaction status
  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
  try {
    const res = await fetch(`${BASE_URL}/${encodeURIComponent(orderId)}/status`, {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = (await res.json()) as MidtransStatusResponse;

    const txStatus = data.transaction_status;
    const fraudStatus = data.fraud_status ?? "accept";

    let newStatus: string | null = null;

    if ((txStatus === "capture" || txStatus === "settlement") && fraudStatus === "accept") {
      newStatus = "paid";
    } else if (txStatus === "expire" || txStatus === "cancel" || txStatus === "deny") {
      newStatus = "cancelled";
    }

    if (newStatus) {
      // Update order status
      await fetch(
        `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&status=eq.pending_payment`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        },
      );
      return newStatus;
    }

    return "pending_payment";
  } catch (e) {
    console.error("[midtrans-status] Check failed:", e);
    return null;
  }
}
