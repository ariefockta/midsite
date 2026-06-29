import { redirect } from "next/navigation";
import { getCurrentTenantContext } from "@/lib/rbac";
import { settleBillingTransaction, verifyMidtransStatus } from "@/lib/billing";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

interface Props {
  searchParams: Promise<{ order_id?: string }>;
}

export default async function BillingSuccessPage({ searchParams }: Props) {
  const { order_id: orderId } = await searchParams;
  const ctx = await getCurrentTenantContext();
  if (!orderId || ctx.role !== "owner" || !ctx.tenant) redirect("/billing");

  const txRes = await fetch(
    `${POSTGREST_URL}/billing_transaction?external_order_id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(ctx.tenant.id)}&select=id,status&limit=1`,
    {
      headers: INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {},
      cache: "no-store",
    },
  );
  const tx = txRes.ok ? (await txRes.json())[0] : null;
  if (!tx) redirect("/billing?payment=invalid");

  try {
    if (tx.status !== "paid") {
      const status = await verifyMidtransStatus(orderId);
      await settleBillingTransaction(orderId, status as unknown as Record<string, unknown>);
    }
    redirect("/billing?payment=success");
  } catch {
    redirect("/billing?payment=pending");
  }
}
