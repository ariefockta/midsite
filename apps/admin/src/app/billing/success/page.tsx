import Link from "next/link";
import { redirect } from "next/navigation";
import { PLANS } from "@midsite/shared/plans";
import { getCurrentTenantContext } from "@/lib/rbac";
import { settleBillingTransaction, verifyMidtransStatus } from "@/lib/billing";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

interface Props {
  searchParams: Promise<{ order_id?: string }>;
}

type BillingTransaction = {
  id: string;
  status: string;
  target_plan_code: keyof typeof PLANS;
  amount_idr: number;
};

export default async function BillingSuccessPage({ searchParams }: Props) {
  const { order_id: orderId } = await searchParams;
  const ctx = await getCurrentTenantContext();
  if (!orderId || ctx.role !== "owner" || !ctx.tenant) redirect("/billing");

  const tx = await getBillingTransaction(orderId, ctx.tenant.id);
  if (!tx) redirect("/billing?payment=invalid");

  let finalStatus = tx.status;
  let statusNote = "Paket Anda sudah aktif dan siap digunakan.";

  try {
    if (tx.status !== "paid") {
      const status = await verifyMidtransStatus(orderId);
      const settled = await settleBillingTransaction(orderId, status as unknown as Record<string, unknown>);
      finalStatus = String(settled.status ?? tx.status);
      if (finalStatus !== "paid") {
        statusNote = "Pembayaran belum settlement. Jika sudah membayar, status akan diperbarui otomatis oleh Midtrans.";
      }
    }
  } catch {
    statusNote = "Pembayaran sedang diproses. Sistem akan memperbarui status saat Midtrans mengirim notifikasi.";
  }

  const isPaid = finalStatus === "paid";
  const plan = PLANS[tx.target_plan_code] ?? PLANS.starter;

  return (
    <main className="min-h-screen bg-gradient-to-br from-surface to-surface-container-low px-4 py-8">
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl items-center justify-center">
        <div className="w-full rounded-3xl border border-outline-variant/20 bg-surface-container-lowest p-6 text-center shadow-card sm:p-8">
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${isPaid ? "bg-tertiary-container/20 text-tertiary" : "bg-secondary-container/20 text-secondary"}`}>
            <span className="material-symbols-outlined text-[36px]">{isPaid ? "check_circle" : "hourglass_top"}</span>
          </div>

          <p className="mt-5 text-label-sm font-semibold uppercase tracking-widest text-primary">Subscription Midsite</p>
          <h1 className="mt-2 text-headline-sm font-bold text-on-surface">
            {isPaid ? "Pembayaran berhasil" : "Pembayaran sedang diproses"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-body-md text-on-surface-variant">{statusNote}</p>

          <div className="mt-6 rounded-2xl bg-surface-container-low p-4 text-left">
            <div className="flex items-center justify-between gap-3 border-b border-outline-variant/20 pb-3">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant">Order ID</span>
              <span className="break-all text-right text-body-sm font-semibold">{orderId}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-outline-variant/20 py-3">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant">Paket</span>
              <span className="text-body-sm font-semibold">{plan.name}</span>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <span className="text-label-sm uppercase tracking-wider text-on-surface-variant">Total</span>
              <span className="text-body-sm font-semibold">Rp{tx.amount_idr.toLocaleString("id-ID")}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/" className="rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container">
              Ke Dashboard Admin
            </Link>
            <Link href="/billing" className="rounded-full border border-outline-variant px-6 py-3 text-body-md font-semibold text-on-surface transition-all hover:bg-surface-container">
              Lihat Billing
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

async function getBillingTransaction(orderId: string, tenantId: string): Promise<BillingTransaction | null> {
  const res = await fetch(
    `${POSTGREST_URL}/billing_transaction?external_order_id=eq.${encodeURIComponent(orderId)}&tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,status,target_plan_code,amount_idr&limit=1`,
    {
      headers: INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {},
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  return (await res.json())[0] ?? null;
}
