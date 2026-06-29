import { NextRequest, NextResponse } from "next/server";
import { downgradeToFree, processBillingCycle } from "@/lib/midtrans-recurring";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const CRON_SECRET = process.env.BILLING_CRON_SECRET ?? "";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!CRON_SECRET || auth !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const res = await fetch(
    `${POSTGREST_URL}/subscription?status=in.(active,past_due)&current_period_end=lte.${today}&select=id,tenant_id,status`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return NextResponse.json({ error: "Failed to fetch subscriptions" }, { status: 500 });
  const subscriptions = await res.json() as Array<{ id: string; tenant_id: string; status: string }>;
  const results = [];

  for (const subscription of subscriptions) {
    const result = await processBillingCycle(subscription.id);
    if (!result.success) {
      if (subscription.status === "past_due") {
        await downgradeToFree(subscription.tenant_id);
      } else {
        await fetch(`${POSTGREST_URL}/subscription?id=eq.${subscription.id}`, {
          method: "PATCH",
          headers: serviceHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ status: "past_due", updated_at: new Date().toISOString() }),
        });
      }
    }
    results.push({ subscriptionId: subscription.id, ...result });
  }

  return NextResponse.json({ processed: results.length, results });
}
