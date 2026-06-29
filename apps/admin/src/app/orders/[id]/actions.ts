"use server";

import { revalidatePath } from "next/cache";
import { transition } from "@midsite/domain";
import { fetchAdminOrderById, fetchAdminOrderItems, transitionOrderStatus } from "@/lib/insforge-orders-detail";
import { sendOrderStatusEmail } from "@/lib/transactional-email";

const STATUS_TO_EVENT: Record<string, string> = {
  paid: "payment_settlement",
  packed: "merchant_pack",
  shipped: "resi_created",
  delivered: "shipping_webhook_delivered",
  cancelled: "merchant_cancel",
  refunded: "refund_completed",
};

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export async function transitionOrderAction(formData: FormData): Promise<void> {
  const orderId = String(formData.get("order_id") ?? "");
  const nextStatus = String(formData.get("next_status") ?? "");
  if (!orderId || !nextStatus) return;

  const order = await fetchAdminOrderById(orderId);
  if (!order) return;

  // Validasi via state machine pure (Property 10).
  const event = STATUS_TO_EVENT[nextStatus];
  if (!event) return;

  // type-safe cast: status from DB checked by CHECK constraint
  const result = transition(
    order.status as Parameters<typeof transition>[0],
    event as Parameters<typeof transition>[1],
  );
  if (result.kind !== "ok" || result.nextStatus !== nextStatus) {
    return;
  }

  await transitionOrderStatus(orderId, nextStatus);
  if (["paid", "shipped", "cancelled"].includes(nextStatus)) {
    const items = await fetchAdminOrderItems(orderId);
    await sendOrderStatusEmail(order, items, nextStatus);
  }
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
}

export async function processReturnAction(formData: FormData): Promise<void> {
  const orderId = String(formData.get("order_id") ?? "");
  const requestId = String(formData.get("request_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const merchantNote = String(formData.get("merchant_note") ?? "").trim();
  const allowed = ["approved", "rejected", "received", "refunded"];
  if (!orderId || !requestId || !allowed.includes(status)) return;
  const order = await fetchAdminOrderById(orderId);
  if (!order) return;

  const response = await fetch(
    `${POSTGREST_URL}/return_request?id=eq.${encodeURIComponent(requestId)}&order_id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(order.tenant_id)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
      },
      body: JSON.stringify({ status, merchant_note: merchantNote, updated_at: new Date().toISOString() }),
    },
  );
  if (!response.ok) return;
  if (status === "refunded") await transitionOrderStatus(orderId, "refunded");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
}
