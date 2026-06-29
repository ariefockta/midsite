// Analytics page wired to real order data for basic stats.
import { adminListTenants } from "@/lib/insforge";
import { adminListOrders, adminTopProducts } from "@/lib/insforge-orders";
import { formatRupiah } from "@/lib/utils";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import Link from "next/link";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function aiAuthHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

interface ProductRow {
  id: string;
  title: string;
  status: string;
}

interface VoucherRow {
  id: string;
  starts_at: string;
  ends_at: string;
  usage_limit: number;
  usage_count: number;
}

async function fetchProducts(tenantId: string): Promise<ProductRow[]> {
  try {
    const res = await fetch(
      `${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,title,status`,
      { headers: aiAuthHeaders(), cache: "no-store" },
    );
    if (!res.ok) return [];
    return (await res.json()) as ProductRow[];
  } catch {
    return [];
  }
}

async function fetchVouchers(tenantId: string): Promise<VoucherRow[]> {
  try {
    const res = await fetch(
      `${POSTGREST_URL}/voucher?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,starts_at,ends_at,usage_limit,usage_count`,
      { headers: aiAuthHeaders(), cache: "no-store" },
    );
    if (!res.ok) return [];
    return (await res.json()) as VoucherRow[];
  } catch {
    return [];
  }
}

function generateAIRecommendations(
  products: ProductRow[],
  topProducts: { product_id: string; title: string; order_count: number; revenue_idr: number }[],
  vouchers: VoucherRow[],
  totalOrders: number,
): string[] {
  const recommendations: string[] = [];

  const topProductIds = new Set(topProducts.map((tp) => tp.product_id));
  for (const product of products.filter((p) => p.status === "published")) {
    if (!topProductIds.has(product.id)) {
      recommendations.push(
        `Produk '${product.title}' belum masuk daftar produk terlaris. Pertimbangkan untuk menampilkannya di konten promosi atau beri voucher khusus.`,
      );
    }
    if (recommendations.length >= 2) break;
  }

  const bestSeller = topProducts[0];
  if (bestSeller) {
    recommendations.push(
      `'${bestSeller.title}' adalah best-seller Anda dengan ${bestSeller.order_count} terjual. Pertimbangkan untuk menonjolkannya di halaman utama.`,
    );
  }

  const now = Date.now();
  const activeVouchers = vouchers.filter((v) => {
    const startsAt = new Date(v.starts_at).getTime();
    const endsAt = new Date(v.ends_at).getTime();
    return startsAt <= now && endsAt >= now && v.usage_count < v.usage_limit;
  });
  if (activeVouchers.length === 0) {
    recommendations.push("Anda belum punya voucher aktif. Buat voucher diskon untuk meningkatkan konversi.");
  }

  if (totalOrders === 0) {
    recommendations.push("Toko Anda belum memiliki pesanan. Bagikan link storefront di media sosial untuk mulai mendapatkan pelanggan.");
  } else if (totalOrders < 5) {
    recommendations.push(`Anda baru memiliki ${totalOrders} pesanan. Pertimbangkan untuk aktif di media sosial dan berikan penawaran menarik.`);
  }

  if (products.length < 3) {
    recommendations.push("Tambahkan lebih banyak produk. Toko dengan minimal 5 produk cenderung memiliki konversi lebih tinggi.");
  }

  return recommendations.slice(0, 5);
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams;
  const tenants = await adminListTenants();
  const tenant = tenants[0];

  // Feature gate: analytics requires Pro+, advanced requires Business.
  if (tenant) {
    const quota = await getTenantQuota(tenant.id);
    if (!hasFeature(quota.planId, "analytics")) {
      return (
        <div className="max-w-lg mx-auto text-center py-16">
          <span className="material-symbols-outlined text-[64px] text-outline-variant/50">analytics</span>
          <h1 className="mt-4 text-headline-md text-on-surface">Analytics Premium</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">
            Lihat performa penjualan, produk terlaris, dan insight pelanggan. Tersedia mulai paket Pro.
          </p>
          <Link href="/billing" className="mt-6 inline-block bg-primary text-on-primary text-body-md font-semibold py-3 px-8 rounded-full hover:bg-primary-container transition-colors">
            Upgrade ke Pro
          </Link>
        </div>
      );
    }
  }

  const quota = tenant ? await getTenantQuota(tenant.id) : null;
  const isAdvanced = quota ? hasFeature(quota.planId, "advancedAnalytics") : false;

  // Date range filter (default 7 days, Pro+ can choose 7/14/30/90)
  const daysFilter = isAdvanced ? Math.min(Number(sp.days) || 7, 90) : 7;

  const orders = tenant ? await adminListOrders(tenant.id) : [];
  const products = tenant ? await fetchProducts(tenant.id) : [];
  const topProducts = tenant ? await adminTopProducts(tenant.id, isAdvanced ? 10 : 5) : [];
  const vouchers = tenant ? await fetchVouchers(tenant.id) : [];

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

  // Orders by day (last N days based on plan)
  const lastNDays: Array<{ date: string; count: number; revenue: number }> = [];
  for (let i = daysFilter - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.created_at.slice(0, 10) === dateStr);
    const dayRevenue = dayOrders
      .filter((o) => ["paid", "packed", "shipped", "delivered"].includes(o.status))
      .reduce((sum, o) => sum + o.total_idr, 0);
    lastNDays.push({ date: dateStr, count: dayOrders.length, revenue: dayRevenue });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Analytics</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Performa toko {tenant?.name ?? ""} dari data real database.
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="receipt_long" label="Total Orders" value={String(totalOrders)} />
        <StatCard icon="payments" label="Gross Revenue" value={formatRupiah(grossRevenue)} />
        <StatCard icon="shopping_cart" label="Avg Order Value" value={formatRupiah(avgOrderValue)} />
        <StatCard icon="check_circle" label="Conversion" value={totalOrders > 0 ? `${Math.round((paidOrders.length / totalOrders) * 100)}%` : "-"} />
      </div>

      {/* Date range filter (Pro+ only) */}
      {isAdvanced && (
        <div className="flex items-center gap-2">
          {[7, 14, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/analytics?days=${d}`}
              className={`px-4 py-2 rounded-full text-body-sm font-medium transition-colors ${
                daysFilter === d
                  ? "bg-primary text-on-primary"
                  : "border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"
              }`}
            >
              {d} hari
            </Link>
          ))}
        </div>
      )}

      {/* Orders by day */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h3 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">trending_up</span>
          Orders ({daysFilter} hari terakhir)
        </h3>
        {totalOrders === 0 ? (
          <div className="h-48 bg-surface-container rounded-xl flex items-center justify-center">
            <p className="text-body-md text-on-surface-variant">Belum ada data order. Lakukan checkout di storefront untuk melihat analytics.</p>
          </div>
        ) : (
          <SalesChart data={lastNDays} />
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

      {/* Top Products Revenue (Pro+ Advanced) */}
      {isAdvanced && topProducts.length > 0 && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <h3 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">leaderboard</span>
            Produk Terlaris - Revenue Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-outline-variant/30">
                  <th className="pb-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">#</th>
                  <th className="pb-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Produk</th>
                  <th className="pb-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider text-right">Terjual</th>
                  <th className="pb-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider text-right">Revenue</th>
                  <th className="pb-3 text-label-sm font-label text-on-surface-variant uppercase tracking-wider text-right">% Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {topProducts.map((tp, idx) => (
                  <tr key={tp.product_id} className="hover:bg-surface-container-low/50">
                    <td className="py-3 text-body-md text-on-surface-variant">{idx + 1}</td>
                    <td className="py-3 text-body-md text-on-surface font-medium">{tp.title}</td>
                    <td className="py-3 text-body-md text-on-surface text-right">{tp.order_count}</td>
                    <td className="py-3 text-body-md text-secondary font-semibold text-right">{formatRupiah(tp.revenue_idr)}</td>
                    <td className="py-3 text-body-md text-on-surface-variant text-right">
                      {grossRevenue > 0 ? `${Math.round((tp.revenue_idr / grossRevenue) * 100)}%` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Recommendations */}
      <AIRecommendationsSection
        products={products}
        topProducts={topProducts}
        vouchers={vouchers}
        totalOrders={totalOrders}
      />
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

function SalesChart({ data }: { data: Array<{ date: string; count: number; revenue: number }> }) {
  const width = 900;
  const height = 280;
  const padding = 36;
  const maxRevenue = Math.max(...data.map((item) => item.revenue), 1);
  const points = data.map((item, index) => {
    const x = padding + (index * (width - padding * 2)) / Math.max(data.length - 1, 1);
    const y = height - padding - (item.revenue / maxRevenue) * (height - padding * 2);
    return { ...item, x, y };
  });
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[680px] w-full" role="img" aria-label="Grafik omzet harian">
        <defs>
          <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity=".28" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((line) => <line key={line} x1={padding} x2={width - padding} y1={padding + line * 52} y2={padding + line * 52} stroke="currentColor" className="text-outline-variant/30" />)}
        <path d={`${path} L ${points.at(-1)?.x} ${height - padding} L ${points[0]?.x} ${height - padding} Z`} fill="url(#sales-fill)" />
        <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <g key={point.date}>
            <circle cx={point.x} cy={point.y} r="5" fill="var(--color-primary)" />
            {(data.length <= 14 || index % Math.ceil(data.length / 7) === 0) && <text x={point.x} y={height - 10} textAnchor="middle" fontSize="12" fill="currentColor" className="text-on-surface-variant">{point.date.slice(5)}</text>}
            <title>{point.date}: {formatRupiah(point.revenue)} · {point.count} pesanan</title>
          </g>
        ))}
      </svg>
    </div>
  );
}

function AIRecommendationsSection({
  products,
  topProducts,
  vouchers,
  totalOrders,
}: {
  products: ProductRow[];
  topProducts: { product_id: string; title: string; order_count: number; revenue_idr: number }[];
  vouchers: VoucherRow[];
  totalOrders: number;
}) {
  const recommendations = generateAIRecommendations(products, topProducts, vouchers, totalOrders);

  if (recommendations.length === 0) return null;

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
      <h3 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">auto_awesome</span>
        Insight AI
      </h3>
      <div className="space-y-3">
        {recommendations.map((rec, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl bg-primary-container/5 border border-primary/10 text-body-md text-on-surface leading-relaxed"
          >
            {rec}
          </div>
        ))}
      </div>
      <p className="text-label-sm text-on-surface-variant mt-4">
        Rekomendasi ini dihasilkan berdasarkan data penjualan dan inventori Anda.
      </p>
    </div>
  );
}
