import { NextRequest, NextResponse } from "next/server";
import {
  settleBillingTransaction,
  updateBillingTransaction,
  verifyMidtransSignature,
} from "@/lib/billing";

interface Notification {
  order_id: string;
  transaction_id?: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as Notification | null;
  if (!body?.order_id || !verifyMidtransSignature(body)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  try {
    if (["capture", "settlement"].includes(body.transaction_status)) {
      await settleBillingTransaction(body.order_id, body as unknown as Record<string, unknown>);
    } else if (["expire", "deny", "cancel"].includes(body.transaction_status)) {
      await updateBillingTransaction(body.order_id, {
        status: body.transaction_status === "expire" ? "expired" : "cancelled",
        provider_transaction_id: body.transaction_id ?? null,
        provider_payment_type: body.payment_type ?? null,
        provider_status: body.transaction_status,
        raw_payload: body,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Webhook processing failed" },
      { status: 500 },
    );
  }
}
