// Webhook handler untuk Midtrans payment notification (Req 12.2-12.7)
// Endpoint: POST /api/webhooks/midtrans
//
// Flow:
// 1. Midtrans kirim POST dengan payload JSON
// 2. Verifikasi signature (SHA-512)
// 3. Idempotency check via webhook_event table
// 4. Update order status sesuai transaction_status
// 5. Return 200 OK

import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";

interface MidtransNotification {
  transaction_id: string;
  order_id: string;
  transaction_status: string;
  fraud_status?: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  payment_type?: string;
}

export async function POST(req: NextRequest) {
  if (!MIDTRANS_SERVER_KEY) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Midtrans key not configured" }, { status: 503 });
    }
    // Stub mode: accept but don't process
    return NextResponse.json({ status: "stub_mode", message: "Midtrans key not configured" });
  }

  let body: MidtransNotification;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 1. Verify signature (Req 12.2)
  // Midtrans signature = SHA512(order_id + status_code + gross_amount + server_key)
  const expectedSignature = createHash("sha512")
    .update(body.order_id + body.status_code + body.gross_amount + MIDTRANS_SERVER_KEY)
    .digest("hex");

  if (body.signature_key !== expectedSignature) {
    // Log invalid signature attempt (Req 12.3)
    console.error("[webhook/midtrans] Invalid signature for order:", body.order_id);
    await logAudit("webhook_signature_invalid", body.order_id, body);
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // 2. Idempotency check (Req 12.4, Property 5)
  const eventId = body.transaction_id || `${body.order_id}-${body.transaction_status}`;
  const existing = await checkWebhookProcessed(eventId);
  if (existing) {
    return NextResponse.json({ status: "already_processed" });
  }

  // 3. Persist raw webhook event (Req 12.7)
  await persistWebhookEvent(eventId, body);

  // 4. Map transaction_status to order status
  const orderId = body.order_id;
  const txStatus = body.transaction_status;
  const fraudStatus = body.fraud_status ?? "accept";

  let newOrderStatus: string | null = null;

  if (txStatus === "capture" || txStatus === "settlement") {
    if (fraudStatus === "accept") {
      newOrderStatus = "paid";
    }
  } else if (txStatus === "expire" || txStatus === "cancel" || txStatus === "deny") {
    newOrderStatus = "cancelled";
  }
  // pending, failure → no status change

  if (newOrderStatus) {
    await updateOrderStatus(orderId, newOrderStatus);

    // Send email on status change (Req 17.1-17.3)
    if (newOrderStatus === "paid") {
      await sendOrderPaidEmail(orderId);
    } else if (newOrderStatus === "cancelled") {
      await sendOrderCancelledEmail(orderId);
    }
  }

  // 5. Mark webhook as processed
  await markWebhookProcessed(eventId);

  return NextResponse.json({ status: "ok" });
}

// --- Helper functions ---

async function checkWebhookProcessed(eventId: string): Promise<boolean> {
  const res = await fetch(
    `${POSTGREST_URL}/webhook_event?external_event_id=eq.${encodeURIComponent(eventId)}&processing_status=eq.processed&select=id&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return false;
  const rows = await res.json();
  return rows.length > 0;
}

async function persistWebhookEvent(eventId: string, payload: unknown): Promise<void> {
  await fetch(`${POSTGREST_URL}/webhook_event`, {
    method: "POST",
    headers: serviceHeaders({
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates",
    }),
    body: JSON.stringify({
      provider: "midtrans",
      external_event_id: eventId,
      signature_status: "verified",
      raw_payload: payload,
      processing_status: "received",
    }),
  });
}

async function markWebhookProcessed(eventId: string): Promise<void> {
  await fetch(
    `${POSTGREST_URL}/webhook_event?external_event_id=eq.${encodeURIComponent(eventId)}`,
    {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ processing_status: "processed", processed_at: new Date().toISOString() }),
    },
  );
}

async function updateOrderStatus(orderId: string, status: string): Promise<void> {
  // Only update if current status is pending_payment (prevent double-processing)
  await fetch(
    `${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}&status=eq.pending_payment`,
    {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ status }),
    },
  );
}

async function logAudit(action: string, resourceId: string, metadata: unknown): Promise<void> {
  await fetch(`${POSTGREST_URL}/audit_log`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      actor_kind: "system",
      action,
      resource_type: "webhook",
      resource_id: resourceId,
      after: metadata,
    }),
  }).catch(() => {}); // best-effort
}


// --- Email helpers for webhook ---

async function sendOrderPaidEmail(orderId: string): Promise<void> {
  try {
    const { sendEmail, orderConfirmationEmail } = await import("@/lib/email");
    const order = await fetchOrder(orderId);
    if (!order) return;
    if (!(await emailEnabled(order.tenant_id, "emailOrderPaid"))) return;
    const items = await fetchItems(orderId);

    const email = orderConfirmationEmail({
      id: order.id,
      customerName: order.customer_name || "Customer",
      totalIdr: order.total_idr,
      items: items.map((i: { product_title: string; quantity: number; unit_price_idr: number }) => ({
        title: i.product_title,
        qty: i.quantity,
        price: i.unit_price_idr * i.quantity,
      })),
    });
    email.to = order.customer_email;
    const sent = await sendEmail(email);

    // Log email
    await fetch(`${POSTGREST_URL}/email_log`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ order_id: orderId, email_type: "order_paid", recipient: order.customer_email, status: sent ? "sent" : "failed" }),
    });
  } catch (e) {
    console.error("[webhook] Email send failed:", e);
  }
}

async function sendOrderCancelledEmail(orderId: string): Promise<void> {
  try {
    const { sendEmail, orderCancelledEmail } = await import("@/lib/email");
    const order = await fetchOrder(orderId);
    if (!order) return;
    if (await emailEnabled(order.tenant_id, "emailCancelled")) {
      const email = orderCancelledEmail({
        id: order.id,
        customerName: order.customer_name || "Customer",
      });
      email.to = order.customer_email;
      await sendEmail(email);
    }

    await restoreInventoryOnce(orderId);
  } catch (e) {
    console.error("[webhook] Cancel email/restore failed:", e);
  }
}

async function restoreInventoryOnce(orderId: string): Promise<void> {
  const order = await fetchOrder(orderId);
  const metadata = order?.metadata ?? {};
  if (!order || metadata.inventory_restored_at) return;

  const items = await fetchItems(orderId);
  for (const item of items) {
    if (!item.variant_id || item.quantity <= 0) continue;
    await fetch(`${POSTGREST_URL}/rpc/restore_inventory`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ p_variant_id: item.variant_id, p_quantity: item.quantity }),
    }).catch(() => {});
  }

  await fetch(`${POSTGREST_URL}/order?id=eq.${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      metadata: {
        ...metadata,
        inventory_restored_at: new Date().toISOString(),
      },
    }),
  }).catch(() => {});
}

async function emailEnabled(tenantId: string, key: "emailOrderPaid" | "emailCancelled"): Promise<boolean> {
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${tenantId}&select=content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return true;
  const rows = await res.json();
  return rows[0]?.content_json?.emailPrefs?.[key] !== false;
}

async function fetchOrder(orderId: string) {
  const res = await fetch(`${POSTGREST_URL}/order?id=eq.${orderId}&select=*&limit=1`, {
    headers: serviceHeaders(),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

async function fetchItems(orderId: string) {
  const res = await fetch(`${POSTGREST_URL}/order_item?order_id=eq.${orderId}&select=*`, {
    headers: serviceHeaders(),
    cache: "no-store",
  });
  if (!res.ok) return [];
  return res.json();
}
