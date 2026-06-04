// Billing upgrade endpoint — POST /api/billing/upgrade
// For MVP: update subscription plan in DB. Midtrans Recurring menyusul.
import { NextRequest, NextResponse } from "next/server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { tenant_id, plan_code } = body;
  if (!tenant_id || !plan_code) {
    return NextResponse.json({ error: "tenant_id and plan_code required" }, { status: 400 });
  }

  const validPlans = ["free", "basic", "pro", "business"];
  if (!validPlans.includes(plan_code)) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  // Update subscription
  const res = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenant_id)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
      },
      body: JSON.stringify({
        plan_code,
        current_period_start: new Date().toISOString().slice(0, 10),
        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        updated_at: new Date().toISOString(),
      }),
    },
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to update subscription" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, plan_code });
}
