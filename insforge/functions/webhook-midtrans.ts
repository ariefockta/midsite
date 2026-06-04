// Insforge Function: Midtrans Webhook Handler
// Deploy to Insforge Deno runtime: POST /functions/v1/webhook-midtrans
//
// Atomic webhook processing with idempotency + signature verification.

const POSTGRES_HOST = Deno.env.get("POSTGRES_HOST") ?? "postgres";
const POSTGRES_PORT = Deno.env.get("POSTGRES_PORT") ?? "5432";
const POSTGRES_DB = Deno.env.get("POSTGRES_DB") ?? "insforge";
const POSTGRES_USER = Deno.env.get("POSTGRES_USER") ?? "postgres";
const POSTGRES_PASSWORD = Deno.env.get("POSTGRES_PASSWORD") ?? "postgres";
const MIDTRANS_SERVER_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") ?? "";

// @ts-ignore Deno postgres
import { Client } from "https://deno.land/x/postgres@v0.19.3/mod.ts";

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  let body: {
    order_id: string;
    transaction_id: string;
    transaction_status: string;
    fraud_status?: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
  };

  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  // 1. Verify signature (Req 12.2)
  if (MIDTRANS_SERVER_KEY) {
    const encoder = new TextEncoder();
    const data = encoder.encode(body.order_id + body.status_code + body.gross_amount + MIDTRANS_SERVER_KEY);
    const hashBuffer = await crypto.subtle.digest("SHA-512", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const expectedSig = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    if (body.signature_key !== expectedSig) {
      return new Response(JSON.stringify({ error: "Invalid signature" }), { status: 401 });
    }
  }

  const client = new Client({
    hostname: POSTGRES_HOST,
    port: Number(POSTGRES_PORT),
    database: POSTGRES_DB,
    user: POSTGRES_USER,
    password: POSTGRES_PASSWORD,
  });

  try {
    await client.connect();
    const eventId = body.transaction_id || `${body.order_id}-${body.transaction_status}`;

    // 2. Idempotency check (Req 12.4)
    const existing = await client.queryObject(
      `SELECT id FROM public.webhook_event WHERE external_event_id = $1 AND processing_status = 'processed' LIMIT 1`,
      [eventId],
    );
    if (existing.rows.length > 0) {
      return new Response(JSON.stringify({ status: "already_processed" }), { status: 200 });
    }

    // 3. Persist raw event
    await client.queryObject(
      `INSERT INTO public.webhook_event (provider, external_event_id, signature_status, raw_payload, processing_status)
       VALUES ('midtrans', $1, 'verified', $2, 'received')
       ON CONFLICT (external_event_id) DO NOTHING`,
      [eventId, JSON.stringify(body)],
    );

    // 4. Determine new order status
    const txStatus = body.transaction_status;
    const fraudStatus = body.fraud_status ?? "accept";
    let newStatus: string | null = null;

    if ((txStatus === "capture" || txStatus === "settlement") && fraudStatus === "accept") {
      newStatus = "paid";
    } else if (txStatus === "expire" || txStatus === "cancel" || txStatus === "deny") {
      newStatus = "cancelled";
    }

    if (newStatus) {
      await client.queryObject("BEGIN");
      try {
        // Update order status (only if currently pending_payment)
        const updateResult = await client.queryObject(
          `UPDATE public."order" SET status = $1, updated_at = NOW()
           WHERE id = $2 AND status = 'pending_payment'
           RETURNING id, tenant_id`,
          [newStatus, body.order_id],
        );

        if (updateResult.rows.length > 0) {
          const order = updateResult.rows[0] as { id: string; tenant_id: string };

          // If cancelled: restore inventory (Req 6.4)
          if (newStatus === "cancelled") {
            const items = await client.queryObject(
              `SELECT variant_id, quantity FROM public.order_item WHERE order_id = $1`,
              [order.id],
            );
            for (const item of items.rows as Array<{ variant_id: string; quantity: number }>) {
              await client.queryObject(
                `UPDATE public.inventory SET quantity = quantity + $1 WHERE variant_id = $2`,
                [item.quantity, item.variant_id],
              );
            }
          }

          // If paid: increment voucher usage (Req 9.6)
          if (newStatus === "paid") {
            const orderData = await client.queryObject(
              `SELECT voucher_id FROM public."order" WHERE id = $1 AND voucher_id IS NOT NULL`,
              [order.id],
            );
            if (orderData.rows.length > 0) {
              const voucherId = (orderData.rows[0] as { voucher_id: string }).voucher_id;
              await client.queryObject(
                `UPDATE public.voucher SET usage_count = usage_count + 1 WHERE id = $1`,
                [voucherId],
              );
            }
          }

          // Insert status history
          await client.queryObject(
            `INSERT INTO public.audit_log (tenant_id, actor_kind, action, resource_type, resource_id, after)
             VALUES ($1, 'system', $2, 'order', $3, $4)`,
            [order.tenant_id, `order_${newStatus}`, order.id, JSON.stringify(body)],
          );
        }

        await client.queryObject("COMMIT");
      } catch (e) {
        await client.queryObject("ROLLBACK");
        throw e;
      }
    }

    // 5. Mark webhook processed
    await client.queryObject(
      `UPDATE public.webhook_event SET processing_status = 'processed', processed_at = NOW() WHERE external_event_id = $1`,
      [eventId],
    );

    return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  } finally {
    await client.end();
  }
}
