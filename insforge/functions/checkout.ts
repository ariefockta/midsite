// Insforge Function: Checkout Orchestrator
// Deploy to Insforge Deno runtime: POST /functions/v1/checkout
//
// Atomic checkout with proper SELECT FOR UPDATE inventory locking.
// Replaces the Next.js server action for production use.

const POSTGRES_HOST = Deno.env.get("POSTGRES_HOST") ?? "postgres";
const POSTGRES_PORT = Deno.env.get("POSTGRES_PORT") ?? "5432";
const POSTGRES_DB = Deno.env.get("POSTGRES_DB") ?? "insforge";
const POSTGRES_USER = Deno.env.get("POSTGRES_USER") ?? "postgres";
const POSTGRES_PASSWORD = Deno.env.get("POSTGRES_PASSWORD") ?? "postgres";
const MIDTRANS_SERVER_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") ?? "";

// @ts-ignore Deno postgres
import { Client } from "https://deno.land/x/postgres@v0.19.3/mod.ts";

interface CheckoutRequest {
  tenant_id: string;
  customer_email: string;
  customer_name: string;
  items: Array<{ variant_id: string; sku: string; product_title: string; variant_title: string; quantity: number; unit_price_idr: number }>;
  shipping_cost_idr: number;
  voucher_code?: string;
  idempotency_key?: string;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  let body: CheckoutRequest;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  if (!body.tenant_id || !body.customer_email || !body.items?.length) {
    return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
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
    const idempotencyKey = body.idempotency_key ?? crypto.randomUUID();

    // Check idempotency
    const existing = await client.queryObject(
      `SELECT id FROM public."order" WHERE tenant_id = $1 AND idempotency_key = $2 LIMIT 1`,
      [body.tenant_id, idempotencyKey],
    );
    if (existing.rows.length > 0) {
      const orderId = (existing.rows[0] as { id: string }).id;
      return new Response(JSON.stringify({ order_id: orderId, idempotent_reuse: true }), { status: 200 });
    }

    // BEGIN atomic transaction
    await client.queryObject("BEGIN");

    try {
      // 1. Lock inventory rows (SELECT FOR UPDATE prevents oversell)
      for (const item of body.items) {
        const inv = await client.queryObject(
          `SELECT quantity FROM public.inventory WHERE variant_id = $1 FOR UPDATE`,
          [item.variant_id],
        );
        const qty = (inv.rows[0] as { quantity: number })?.quantity ?? 0;
        if (qty < item.quantity) {
          await client.queryObject("ROLLBACK");
          return new Response(JSON.stringify({
            error: "insufficient_stock",
            variant_id: item.variant_id,
            available: qty,
            requested: item.quantity,
          }), { status: 409 });
        }
      }

      // 2. Calculate totals
      const subtotal = body.items.reduce((s, i) => s + i.unit_price_idr * i.quantity, 0);
      const shipping = Math.max(0, body.shipping_cost_idr);
      const voucherDiscount = 0; // TODO: validate voucher
      const total = Math.max(0, subtotal - voucherDiscount + shipping);

      // 3. Insert order
      const orderResult = await client.queryObject(
        `INSERT INTO public."order" (tenant_id, customer_email, customer_name, status, subtotal_idr, voucher_discount_idr, shipping_cost_idr, total_idr, idempotency_key, payment_expires_at)
         VALUES ($1, $2, $3, 'pending_payment', $4, $5, $6, $7, $8, NOW() + INTERVAL '24 hours')
         RETURNING id`,
        [body.tenant_id, body.customer_email, body.customer_name, subtotal, voucherDiscount, shipping, total, idempotencyKey],
      );
      const orderId = (orderResult.rows[0] as { id: string }).id;

      // 4. Insert order items
      for (const item of body.items) {
        await client.queryObject(
          `INSERT INTO public.order_item (tenant_id, order_id, variant_id, sku, product_title, variant_title, quantity, unit_price_idr)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [body.tenant_id, orderId, item.variant_id, item.sku, item.product_title, item.variant_title, item.quantity, item.unit_price_idr],
        );
      }

      // 5. Deduct inventory
      for (const item of body.items) {
        await client.queryObject(
          `UPDATE public.inventory SET quantity = quantity - $1, updated_at = NOW() WHERE variant_id = $2`,
          [item.quantity, item.variant_id],
        );
      }

      // 6. Insert outbox for email (will be processed by email worker)
      await client.queryObject(
        `INSERT INTO public.audit_log (tenant_id, actor_kind, action, resource_type, resource_id, after)
         VALUES ($1, 'system', 'order_created', 'order', $2, $3)`,
        [body.tenant_id, orderId, JSON.stringify({ total, items: body.items.length })],
      );

      // COMMIT
      await client.queryObject("COMMIT");

      // 7. Init Midtrans Snap (outside transaction)
      let snapToken: string | null = null;
      let redirectUrl: string | null = null;

      if (MIDTRANS_SERVER_KEY) {
        const snapRes = await fetch("https://app.sandbox.midtrans.com/snap/v1/transactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${btoa(MIDTRANS_SERVER_KEY + ":")}`,
          },
          body: JSON.stringify({
            transaction_details: { order_id: orderId, gross_amount: total },
            customer_details: { email: body.customer_email, first_name: body.customer_name },
            callbacks: { finish: `http://localhost:3000/payment/success?order_id=${orderId}` },
          }),
        });
        if (snapRes.ok) {
          const snapData = await snapRes.json();
          snapToken = snapData.token;
          redirectUrl = snapData.redirect_url;
          // Persist token
          await client.queryObject(
            `UPDATE public."order" SET payment_provider_token = $1, payment_provider_url = $2 WHERE id = $3`,
            [snapToken, redirectUrl, orderId],
          );
        }
      }

      return new Response(JSON.stringify({
        order_id: orderId,
        total_idr: total,
        snap_token: snapToken,
        redirect_url: redirectUrl ?? `/payment/stub?order_id=${orderId}`,
      }), { status: 201 });

    } catch (e) {
      await client.queryObject("ROLLBACK");
      throw e;
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  } finally {
    await client.end();
  }
}
