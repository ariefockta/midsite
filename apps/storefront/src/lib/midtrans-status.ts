// Check transaction status via Midtrans API
// Used as fallback when webhook can't reach localhost
import "server-only";
import { serviceHeaders } from "@/lib/postgrest-service";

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
 * Includes retry logic for Midtrans Sandbox delay.
 */
export async function syncPaymentStatus(orderId: string): Promise<string | null> {
  if (!MIDTRANS_SERVER_KEY) return null;

  // First check current order status — skip if already updated
  const orderRes = await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&select=status,payment_provider_token&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!orderRes.ok) return null;
  const [order] = await orderRes.json();
  if (!order || order.status !== "pending_payment") return order?.status ?? null;
  if (String(order.payment_provider_token ?? "").startsWith("MANUAL-")) return "pending_payment";

  // Query Midtrans for transaction status (with retry for sandbox delay)
  const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${BASE_URL}/${encodeURIComponent(orderId)}/status`, {
        headers: {
          Accept: "application/json",
          Authorization: `Basic ${auth}`,
        },
        cache: "no-store",
      });

      if (!res.ok) {
        console.error(`[midtrans-status] Attempt ${attempt}: HTTP ${res.status}`);
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 1500)); // wait 1.5s before retry
          continue;
        }
        return null;
      }

      const data = (await res.json()) as MidtransStatusResponse;
      const txStatus = data.transaction_status;
      const fraudStatus = data.fraud_status ?? "accept";

      let newStatus: string | null = null;

      if ((txStatus === "capture" || txStatus === "settlement") && fraudStatus === "accept") {
        newStatus = "paid";
      } else if (txStatus === "expire" || txStatus === "cancel" || txStatus === "deny") {
        newStatus = "cancelled";
      } else if (txStatus === "pending" && attempt < maxAttempts) {
        // Midtrans hasn't settled yet — wait and retry
        console.log(`[midtrans-status] Attempt ${attempt}: still pending, retrying...`);
        await new Promise((r) => setTimeout(r, 2000)); // wait 2s
        continue;
      }

      if (newStatus) {
        // Update order status
        const patchRes = await fetch(
          `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&status=eq.pending_payment`,
          {
            method: "PATCH",
            headers: serviceHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ status: newStatus }),
          },
        );
        if (!patchRes.ok) {
          console.error(`[midtrans-status] PATCH failed: ${patchRes.status} ${await patchRes.text()}`);
        }
        return newStatus;
      }

      return "pending_payment";
    } catch (e) {
      console.error(`[midtrans-status] Attempt ${attempt} error:`, e);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return null;
    }
  }

  return null;
}
