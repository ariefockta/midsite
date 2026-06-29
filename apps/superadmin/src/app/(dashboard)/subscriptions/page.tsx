// Subscriptions — semua langganan
import { formatRupiah } from "@/lib/utils";
import { getPlanById } from "@midsite/shared/plans";
import { serviceHeaders } from "@/lib/postgrest";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Sub {
  id: string;
  tenant_name: string;
  plan_name: string;
  price_idr: number;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  created_at: string;
}

interface BillingTransaction {
  id: string;
  external_order_id: string;
  tenant_name: string;
  purpose: string;
  target_plan_code: string;
  amount_idr: number;
  status: string;
  provider_status: string | null;
  paid_at: string | null;
  created_at: string;
}

async function fetchBillingData(): Promise<{ subscriptions: Sub[]; transactions: BillingTransaction[] }> {
  const [subscriptionResponse, transactionResponse] = await Promise.all([
    fetch(
      `${POSTGREST_URL}/subscription?select=id,plan_code,status,current_period_start,current_period_end,created_at,tenant:tenant_id(name)&order=created_at.desc`,
      { headers: serviceHeaders(), cache: "no-store" },
    ),
    fetch(
      `${POSTGREST_URL}/billing_transaction?select=id,external_order_id,purpose,target_plan_code,amount_idr,status,provider_status,paid_at,created_at,tenant:tenant_id(name)&order=created_at.desc&limit=100`,
      { headers: serviceHeaders(), cache: "no-store" },
    ),
  ]);
  const raw = subscriptionResponse.ok ? await subscriptionResponse.json() : [];
  const transactionRows = transactionResponse.ok ? await transactionResponse.json() : [];

  return {
    subscriptions: raw.map((s: Record<string, unknown>) => ({
    id: s.id,
    tenant_name: (s.tenant as { name?: string })?.name ?? "-",
    plan_name: getPlanById(String(s.plan_code)).name,
    price_idr: getPlanById(String(s.plan_code)).priceIdr,
    status: s.status as string,
    current_period_start: s.current_period_start as string | null,
    current_period_end: s.current_period_end as string | null,
    created_at: s.created_at as string,
    })),
    transactions: transactionRows.map((transaction: Record<string, unknown>) => ({
      id: String(transaction.id),
      external_order_id: String(transaction.external_order_id),
      tenant_name: (transaction.tenant as { name?: string })?.name ?? "-",
      purpose: String(transaction.purpose),
      target_plan_code: String(transaction.target_plan_code),
      amount_idr: Number(transaction.amount_idr ?? 0),
      status: String(transaction.status),
      provider_status: transaction.provider_status ? String(transaction.provider_status) : null,
      paid_at: transaction.paid_at ? String(transaction.paid_at) : null,
      created_at: String(transaction.created_at),
    })),
  };
}

const STATUS_STYLE: Record<string, string> = {
  active: "bg-tertiary-container/20 text-tertiary",
  trialing: "bg-primary-container/20 text-primary",
  past_due: "bg-secondary-container/20 text-secondary",
  cancelled: "bg-error-container/20 text-error",
  expired: "bg-surface-container text-on-surface-variant",
  paid: "bg-tertiary-container/20 text-tertiary",
  pending: "bg-secondary-container/20 text-secondary",
  failed: "bg-error-container/20 text-error",
  refunded: "bg-primary-container/20 text-primary",
};

export default async function SubscriptionsPage() {
  const { subscriptions: subs, transactions } = await fetchBillingData();
  const activeSubs = subs.filter((s) => s.status === "active");
  const mrr = activeSubs.reduce((sum, s) => sum + s.price_idr, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-md text-on-surface font-bold">Langganan</h1>
        <p className="text-body-md text-on-surface-variant mt-1">{subs.length} total · MRR: {formatRupiah(mrr)}/bulan</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <p className="text-label-md text-on-surface-variant">MRR</p>
          <p className="text-headline-sm text-tertiary font-bold mt-1">{formatRupiah(mrr)}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <p className="text-label-md text-on-surface-variant">Aktif</p>
          <p className="text-headline-sm text-on-surface font-bold mt-1">{activeSubs.length}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <p className="text-label-md text-on-surface-variant">Churn</p>
          <p className="text-headline-sm text-error font-bold mt-1">{subs.filter((s) => s.status === "cancelled").length}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-outline-variant/30 bg-surface-container-low">
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">MERCHANT</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">PLAN</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">HARGA</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">STATUS</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">PERIODE</th>
            </tr>
          </thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/50 transition-colors">
                <td className="px-6 py-4 text-body-md text-on-surface font-medium">{s.tenant_name}</td>
                <td className="px-6 py-4 text-body-md text-on-surface">{s.plan_name}</td>
                <td className="px-6 py-4 text-body-md text-on-surface font-medium">{formatRupiah(s.price_idr)}/bln</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-label-sm font-semibold ${STATUS_STYLE[s.status] ?? STATUS_STYLE.expired}`}>
                    {s.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-label-sm text-on-surface-variant">
                  {s.current_period_start && s.current_period_end
                    ? `${new Date(s.current_period_start).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} — ${new Date(s.current_period_end).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
                    : new Date(s.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </td>
              </tr>
            ))}
            {subs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-body-md text-on-surface-variant">Belum ada subscription.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
        <div className="border-b border-outline-variant/20 px-6 py-5">
          <h2 className="text-title-lg font-bold text-on-surface">Transaksi Langganan</h2>
          <p className="mt-1 text-body-sm text-on-surface-variant">Ledger pembayaran tenant ke platform.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-surface-container-low">
              <tr>
                <th className="px-5 py-3 text-left text-label-sm">ORDER ID</th>
                <th className="px-5 py-3 text-left text-label-sm">MERCHANT</th>
                <th className="px-5 py-3 text-left text-label-sm">TUJUAN</th>
                <th className="px-5 py-3 text-left text-label-sm">PAKET</th>
                <th className="px-5 py-3 text-left text-label-sm">NOMINAL</th>
                <th className="px-5 py-3 text-left text-label-sm">STATUS</th>
                <th className="px-5 py-3 text-left text-label-sm">WAKTU</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-outline-variant/20">
                  <td className="px-5 py-4 font-mono text-label-sm">{transaction.external_order_id}</td>
                  <td className="px-5 py-4 font-semibold">{transaction.tenant_name}</td>
                  <td className="px-5 py-4 capitalize">{transaction.purpose}</td>
                  <td className="px-5 py-4">{getPlanById(transaction.target_plan_code).name}</td>
                  <td className="px-5 py-4 font-semibold">{formatRupiah(transaction.amount_idr)}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-label-sm font-semibold ${STATUS_STYLE[transaction.status] ?? "bg-surface-container text-on-surface-variant"}`}>
                      {transaction.status}
                    </span>
                    {transaction.provider_status && <p className="mt-1 text-label-sm text-on-surface-variant">{transaction.provider_status}</p>}
                  </td>
                  <td className="px-5 py-4 text-body-sm text-on-surface-variant">
                    {new Date(transaction.paid_at ?? transaction.created_at).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={7} className="px-6 py-10 text-center text-on-surface-variant">Belum ada transaksi billing.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
