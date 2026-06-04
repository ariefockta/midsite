// Subscriptions — semua langganan
import { formatRupiah } from "@/lib/utils";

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

async function fetchSubscriptions(): Promise<Sub[]> {
  const res = await fetch(
    `${POSTGREST_URL}/subscription?select=id,status,current_period_start,current_period_end,created_at,tenant:tenant_id(name),plan:plan_id(name,price_idr)&order=created_at.desc`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  const raw = await res.json();

  return raw.map((s: Record<string, unknown>) => ({
    id: s.id,
    tenant_name: (s.tenant as { name?: string })?.name ?? "-",
    plan_name: (s.plan as { name?: string })?.name ?? "-",
    price_idr: (s.plan as { price_idr?: number })?.price_idr ?? 0,
    status: s.status as string,
    current_period_start: s.current_period_start as string | null,
    current_period_end: s.current_period_end as string | null,
    created_at: s.created_at as string,
  }));
}

const STATUS_STYLE: Record<string, string> = {
  active: "bg-tertiary-container/20 text-tertiary",
  trialing: "bg-primary-container/20 text-primary",
  past_due: "bg-secondary-container/20 text-secondary",
  cancelled: "bg-error-container/20 text-error",
  expired: "bg-surface-container text-on-surface-variant",
};

export default async function SubscriptionsPage() {
  const subs = await fetchSubscriptions();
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
    </div>
  );
}
