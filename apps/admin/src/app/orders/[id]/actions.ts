"use server";

import { revalidatePath } from "next/cache";
import { transition } from "@midsite/domain";
import { fetchAdminOrderById, transitionOrderStatus } from "@/lib/insforge-orders-detail";

const STATUS_TO_EVENT: Record<string, string> = {
  paid: "payment_settlement",
  packed: "merchant_pack",
  shipped: "resi_created",
  delivered: "shipping_webhook_delivered",
  cancelled: "merchant_cancel",
  refunded: "refund_completed",
};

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
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
}
