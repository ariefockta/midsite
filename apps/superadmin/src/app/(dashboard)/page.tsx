// Super Admin Dashboard — Platform Overview
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function fetchDashboard() {
  const [tenantsRes, subsRes, plansRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/tenant?select=id,name,subdomain,created_at&order=created_at.desc`, { cache: "no-store" }),
    fetch(`${POSTGREST_URL}/subscription?select=id,tenant_id,status,plan:plan_id(name,price_idr),created_at`, { cache: "no-store" }),
    fetch(`${POSTGREST_URL}/plan?select=id,name,price_idr`, { cache: "no-store" }),
  ]);

  const tenants = tenantsRes.ok ? await tenantsRes.json() : [];
  const subscriptions = subsRes.ok ? await subsRes.json() : [];
  const plans = plansRes.ok ? await plansRes.json() : [];

  const activeSubs = subscriptions.filter((s: { status: string }) => s.status === "active");
  const mrr = activeSubs.reduce((sum: number, s: { plan?: { price_idr?: number } }) => sum + (s.plan?.price_idr ?? 0), 0);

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
