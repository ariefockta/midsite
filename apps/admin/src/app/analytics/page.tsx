// Analytics page — wired to real order data for basic stats
import { adminListTenants } from "@/lib/insforge";
import { adminListOrders } from "@/lib/insforge-orders";
import { formatRupiah } from "@/lib/utils";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import Link from "next/link";

export default async function AnalyticsPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];

  // Feature gate: analytics requires Basic+, advanced requires Pro+
  if (tenant) {
    const quota = await getTenantQuota(tenant.id);
    if (!hasFeature(quota.planId, "analytics")) {
      return (
        <div className="max-w-lg mx-auto text-center py-16">
          <span className="material-symbols-outlined text-[64px] text-outline-variant/50">analytics</span>
          <h1 className="mt-4 text-headline-md text-on-surface">Analytics — Fitur Premium</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">
            Lihat performa penjualan, produk terlaris, dan insight pelanggan. Tersedia mulai paket Basic.
          </p>
          <Link href="/billing" className="mt-6 inline-block bg-primary text-on-primary text-body-md font-semibold py-3 px-8 rounded-full hover:bg-primary-container transition-colors">
            Upgrade ke Basic
          </Link>
        </div>
      );
    }
  }

  const orders = tenant ? await adminListOrders(tenant.id) : [];

  // Calculate real stats from orders
  const totalOrders = orders.length;
  const paidOrders = orders.filter((o) => ["paid", "packed", "shipped", "delivered"].includes(o.status));
  const grossRevenue = paidOrders.reduce((sum, o) => sum + o.total_idr, 0);
  const avgOrderValue = paidOrders.length > 0 ? Math.round(grossRevenue / paidOrders.length) : 0;

  // Orders by status
  const statusCounts: Record<string, number> = {};
  for (const o of orders) {
    statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
  }

  // Orders by day (last 7 days)
  const last7Days: Array<{ date: string; count: number; revenue: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.created_at.slice(0, 10) === dateStr);
    const dayRevenue = dayOrders
      .filter((o) => ["paid", "packed", "shipped", "delivered"].includes(o.status))
      .reduce((sum, o) => sum + o.total_idr, 0);
    last7Days.push({ date: dateStr, count: dayOrders.length, revenue: dayRevenue });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Analytics</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Performa toko {tenant?.name ?? ""} — data real dari database.
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="receipt_long" label="Total Orders" value={String(totalOrders)} />
        <StatCard icon="payments" label="Gross Revenue" value={formatRupiah(grossRevenue)} />
        <StatCard icon="shopping_cart" label="Avg Order Value" value={formatRupiah(avgOrderValue)} />
        <StatCard icon="check_circle" label="Conversion" value={totalOrders > 0 ? `${Math.round((paidOrders.length / totalOrders) * 100)}%` : "—"} />
      </div>

      {/* Orders by day */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h3 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">trending_up</span>
          Orders (7 hari terakhir)
        </h3>
        {totalOrders === 0 ? (
          <div className="h-48 bg-surface-container rounded-xl flex items-center justify-center">
            <p className="text-body-md text-on-surface-variant">Belum ada data order. Lakukan checkout di storefront untuk melihat analytics.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {last7Days.map((day) => (
              <div key={day.date} className="flex items-center gap-4 p-3 rounded-lg hover:bg-surface-container-low transition-colors">
                <span className="text-body-md text-on-surface-variant w-24 font-mono">{day.date.slice(5)}</span>
                <div className="flex-1 h-6 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${totalOrders > 0 ? (day.count / Math.max(...last7Days.map((d) => d.count), 1)) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-body-md text-on-surface font-medium w-8 text-right">{day.count}</span>
                <span className="text-body-md text-secondary font-medium w-24 text-right">{formatRupiah(day.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Orders by status */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h3 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">donut_large</span>
          Orders by Status
        </h3>
        {totalOrders === 0 ? (
          <p className="text-body-md text-on-surface-variant">Belum ada data.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div key={status} className="p-3 rounded-xl border border-outline-variant/30 text-center">
                <p className="text-headline-md text-on-surface font-bold">{count}</p>
                <p className="text-label-sm font-label text-on-surface-variant capitalize">{status.replace("_", " ")}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
      <div className="flex items-center gap-3 mb-3">
        <span className="material-symbols-outlined text-primary">{icon}</span>
        <span className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-headline-md text-on-surface font-bold">{value}</p>
    </div>
  );
}
