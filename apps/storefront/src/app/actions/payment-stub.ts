"use server";

import { redirect } from "next/navigation";
import { markOrderPaid } from "@/lib/orders";

export async function simulatePaidAction(formData: FormData): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Payment stub dinonaktifkan di production");
  }
  const orderId = String(formData.get("order_id") ?? "");
  if (!orderId) return;
  await markOrderPaid(orderId);
  redirect(`/order/${orderId}` as never);
}
