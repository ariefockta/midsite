// Super Admin Dashboard — Platform Overview
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { getPlanById } from "@midsite/shared/plans";
import { serviceHeaders } from "@/lib/postgrest";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function fetchDashboard() {
  const [tenantsRes, subsRes, plansRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/tenant?select=id,name,subdomain,created_at&order=created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/subscription?select=id,tenant_id,plan_code,status,created_at`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/plan?select=code,price_idr`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);

  const tenants = tenantsRes.ok ? await tenantsRes.json() : [];
  const subscriptions = subsRes.ok ? await subsRes.json() : [];
  const plans = plansRes.ok ? await plansRes.json() : [];

  const activeSubs = subscriptions.filter((s: { status: string }) => s.status === "active");
  const priceMap = new Map<string, number>(
    plans.map((plan: { code: string; price_idr: number }) => [plan.code, plan.price_idr] as const),
  );
  const mrr = activeSubs.reduce(
    (sum: number, s: { plan_code: string }) => sum + (priceMap.get(s.plan_code) ?? getPlanById(s.plan_code).priceIdr),
    0,
  );

  // Recent merchants (last 5)
  const recentMerchants = tenants.slice(0, 5);

  return {
    totalMerchants: tenants.length,
    totalSubscriptions: subscriptions.length,
    activeSubscriptions: activeSubs.length,
    mrr,
    arr: mrr * 12,
    plans,
    recentMerchants,
    growth: Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      const month = date.toISOString().slice(0, 7);
      return {
        month,
        merchants: tenants.filter((item: { created_at: string }) => item.created_at.slice(0, 7) <= month).length,
        subscriptions: activeSubs.filter((item: { created_at: string }) => item.created_at.slice(0, 7) <= month).length,
      };
    }),
  };
}

export default async function DashboardPage() {
  const data = await fetchDashboard();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-headline-lg text-on-surface font-bold">Dashboard</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Overview platform Midsite</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="group" label="Total Pengguna" value={String(data.totalMerchants)} color="text-primary" />
        <StatCard icon="credit_card" label="Subscriber Aktif" value={String(data.activeSubscriptions)} color="text-tertiary" />
        <StatCard icon="trending_up" label="MRR (Bulanan)" value={formatRupiah(data.mrr)} color="text-secondary" />
        <StatCard icon="savings" label="ARR (Tahunan)" value={formatRupiah(data.arr)} color="text-tertiary" />
      </div>

      <PlatformChart data={data.growth} />

      {/* Recent Merchants */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card">
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/20">
          <h2 className="text-title-md text-on-surface font-semibold">Merchant Terbaru</h2>
          <Link href="/merchants" className="text-body-md text-primary hover:underline">Lihat semua →</Link>
        </div>
        <div className="divide-y divide-outline-variant/20">
          {data.recentMerchants.map((t: { id: string; name: string; subdomain: string; created_at: string }) => (
            <Link key={t.id} href={`/merchants/${t.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-surface-container-low/50 transition-colors">
              <div>
                <p className="text-body-md text-on-surface font-medium">{t.name}</p>
                <p className="text-label-sm text-on-surface-variant font-mono">{t.subdomain}</p>
              </div>
              <span className="text-label-sm text-on-surface-variant">
                {new Date(t.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            </Link>
          ))}
          {data.recentMerchants.length === 0 && (
            <div className="px-6 py-8 text-center text-body-md text-on-surface-variant">Belum ada merchant.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function PlatformChart({ data }: { data: Array<{ month: string; merchants: number; subscriptions: number }> }) {
  const max = Math.max(...data.flatMap((item) => [item.merchants, item.subscriptions]), 1);
  return (
    <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card">
      <div className="mb-5"><h2 className="text-title-lg font-semibold">Pertumbuhan Platform</h2><p className="text-body-sm text-on-surface-variant">Merchant dan subscriber aktif dalam enam bulan terakhir.</p></div>
      <div className="flex h-64 items-end gap-3 sm:gap-6">
        {data.map((item) => (
          <div key={item.month} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <div className="flex h-52 w-full items-end justify-center gap-1 sm:gap-2">
              <div title={`${item.merchants} merchant`} className="w-1/2 max-w-10 rounded-t-lg bg-primary" style={{ height: `${Math.max(6, item.merchants / max * 100)}%` }} />
              <div title={`${item.subscriptions} subscriber`} className="w-1/2 max-w-10 rounded-t-lg bg-tertiary" style={{ height: `${Math.max(6, item.subscriptions / max * 100)}%` }} />
            </div>
            <span className="truncate text-[11px] text-on-surface-variant">{item.month.slice(5)}/{item.month.slice(2, 4)}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-5 text-label-sm"><span className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-primary" />Merchant</span><span className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-tertiary" />Subscriber aktif</span></div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
      <div className="flex items-center gap-2 mb-3">
        <span className={`material-symbols-outlined ${color} text-[22px]`}>{icon}</span>
        <span className="text-label-md text-on-surface-variant">{label}</span>
      </div>
      <p className="text-headline-md text-on-surface font-bold">{value}</p>
    </div>
  );
}
