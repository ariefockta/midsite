// Dashboard — pixel-match to merchant_dashboard_overview/code.html reference
import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { adminListOrders, adminFulfillmentStats } from "@/lib/insforge-orders";
import { formatRupiah } from "@/lib/utils";
import { getLocale } from "@/lib/locale";
import { t } from "@midsite/shared/i18n";

export default async function DashboardPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];
  const stats = tenant ? await adminFulfillmentStats(tenant.id) : null;
  const orders = tenant ? await adminListOrders(tenant.id) : [];
  const locale = await getLocale();

  return (
    <div className="max-w-container mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-headline-md text-on-surface">{t("dashboard.overview", locale)}</h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-label-sm font-label bg-tertiary-container/20 text-tertiary border border-tertiary/20 shadow-sm">
              <span className="w-1.5 h-1.5 bg-tertiary rounded-full mr-1.5 animate-pulse" />
              Pro Plan
            </span>
          </div>
          <p className="text-body-md text-on-surface-variant mt-1">{t("dashboard.subtitle", locale)}</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="h-10 px-4 rounded-lg border border-outline-variant text-on-surface bg-surface-container-lowest hover:bg-surface-container flex items-center gap-2 text-body-md transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">calendar_today</span>
            {t("dashboard.last7days", locale)}
          </button>
          <Link href="/analytics" className="h-10 px-4 rounded-lg bg-primary text-on-primary hover:bg-tertiary flex items-center gap-2 text-body-md font-medium transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">download</span>
            {t("dashboard.export", locale)}
          </Link>
        </div>
      </div>

      {/* Metrics Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter mb-gutter">
        {/* Card 1: Total Sales */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30 flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-body-md text-on-surface-variant mb-1">{t("dashboard.totalSales", locale)}</p>
              <h3 className="text-headline-md text-on-surface">{formatRupiah(stats?.grossIdr ?? 0)}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">payments</span>
            </div>
          </div>
          <div className="flex items-end justify-between mt-4">
            <div className="flex items-center gap-1 text-tertiary text-label-sm font-label bg-tertiary/10 px-2 py-1 rounded-md">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +12.5%
            </div>
            <div className="flex items-end gap-1 h-8 opacity-70 group-hover:opacity-100 transition-opacity">
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"30%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"50%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"40%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"70%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"60%"}} />
              <div className="w-1.5 bg-primary rounded-t-sm" style={{height:"90%"}} />
            </div>
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30 flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-body-md text-on-surface-variant mb-1">{t("dashboard.totalOrders", locale)}</p>
              <h3 className="text-headline-md text-on-surface">{stats?.total ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-secondary-container/20 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined">local_mall</span>
            </div>
          </div>
          <div className="flex items-end justify-between mt-4">
            <div className="flex items-center gap-1 text-tertiary text-label-sm font-label bg-tertiary/10 px-2 py-1 rounded-md">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +8.2%
            </div>
            <div className="flex items-end gap-1 h-8 opacity-70 group-hover:opacity-100 transition-opacity">
              <div className="w-1.5 bg-secondary/40 rounded-t-sm" style={{height:"40%"}} />
              <div className="w-1.5 bg-secondary/40 rounded-t-sm" style={{height:"60%"}} />
              <div className="w-1.5 bg-secondary/40 rounded-t-sm" style={{height:"50%"}} />
              <div className="w-1.5 bg-secondary/40 rounded-t-sm" style={{height:"80%"}} />
              <div className="w-1.5 bg-secondary/40 rounded-t-sm" style={{height:"70%"}} />
              <div className="w-1.5 bg-secondary rounded-t-sm" style={{height:"100%"}} />
            </div>
          </div>
        </div>

        {/* Card 3: Store Visitors */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30 flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-body-md text-on-surface-variant mb-1">{t("dashboard.paidOrders", locale)}</p>
              <h3 className="text-headline-md text-on-surface">{stats?.paid ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">visibility</span>
            </div>
          </div>
          <div className="flex items-end justify-between mt-4">
            <div className="flex items-center gap-1 text-tertiary text-label-sm font-label bg-tertiary/10 px-2 py-1 rounded-md">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              —
            </div>
            <div className="flex items-end gap-1 h-8 opacity-70 group-hover:opacity-100 transition-opacity">
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"80%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"90%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"60%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"70%"}} />
              <div className="w-1.5 bg-primary/40 rounded-t-sm" style={{height:"50%"}} />
              <div className="w-1.5 bg-primary rounded-t-sm" style={{height:"40%"}} />
            </div>
          </div>
        </div>

        {/* Card 4: Conversion Rate */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30 flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-body-md text-on-surface-variant mb-1">{t("dashboard.pendingOrders", locale)}</p>
              <h3 className="text-headline-md text-on-surface">{stats?.pending ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-tertiary-container/20 flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined">schedule</span>
            </div>
          </div>
          <div className="flex items-end justify-between mt-4">
            <div className="flex items-center gap-1 text-tertiary text-label-sm font-label bg-tertiary/10 px-2 py-1 rounded-md">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +1.1%
            </div>
            <div className="flex items-end gap-1 h-8 opacity-70 group-hover:opacity-100 transition-opacity">
              <div className="w-1.5 bg-tertiary/40 rounded-t-sm" style={{height:"20%"}} />
              <div className="w-1.5 bg-tertiary/40 rounded-t-sm" style={{height:"30%"}} />
              <div className="w-1.5 bg-tertiary/40 rounded-t-sm" style={{height:"40%"}} />
              <div className="w-1.5 bg-tertiary/40 rounded-t-sm" style={{height:"40%"}} />
              <div className="w-1.5 bg-tertiary/40 rounded-t-sm" style={{height:"60%"}} />
              <div className="w-1.5 bg-tertiary rounded-t-sm" style={{height:"80%"}} />
            </div>
          </div>
        </div>
      </div>

      {/* Lower Section: Recent Orders (2/3) + Top Products (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
        {/* Recent Orders Table */}
        <div className="xl:col-span-2 bg-surface-container-lowest rounded-xl shadow-card border border-outline-variant/30 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-outline-variant/50 flex justify-between items-center">
            <h3 className="text-title-lg text-on-surface">{t("dashboard.recentOrders", locale)}</h3>
            <Link href="/orders" className="text-body-md text-primary hover:underline flex items-center gap-1">
              {t("dashboard.viewAll", locale)} <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant text-label-sm font-label uppercase tracking-wider">
                  <th className="p-4 font-medium">Order ID</th>
                  <th className="p-4 font-medium">Customer</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Amount</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="text-body-md text-on-surface">
                {orders.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-on-surface-variant">No orders yet</td></tr>
                ) : orders.slice(0, 4).map((o, idx) => {
                  const initials = (o.customer_name || o.customer_email || "??").slice(0, 2).toUpperCase();
                  const colors = ["bg-primary-container text-on-primary-container", "bg-secondary-container text-on-secondary-container", "bg-tertiary-container text-on-tertiary-container", "bg-error-container text-on-error-container"];
                  const statusStyles: Record<string, string> = {
                    paid: "bg-tertiary/10 text-tertiary",
                    pending_payment: "bg-surface-container-highest text-on-surface-variant",
                    shipped: "bg-primary/10 text-primary",
                    cancelled: "bg-error/10 text-error",
                    delivered: "bg-tertiary/10 text-tertiary",
                  };
                  return (
                    <tr key={o.id} className={`border-b border-outline-variant/20 hover:bg-surface-container-low/50 transition-colors ${idx % 2 ? "bg-surface-container-lowest" : ""}`}>
                      <td className="p-4 font-medium text-primary">#{o.id.slice(0, 8)}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${colors[idx % 4]}`}>{initials}</div>
                          {o.customer_name || o.customer_email}
                        </div>
                      </td>
                      <td className="p-4 text-on-surface-variant">{new Date(o.created_at).toLocaleDateString("id-ID")}</td>
                      <td className="p-4 font-medium">{formatRupiah(o.total_idr)}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-label font-semibold uppercase tracking-wider ${statusStyles[o.status] ?? "bg-surface-container-high text-on-surface-variant"}`}>
                          {o.status.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-surface-container-lowest rounded-xl shadow-card border border-outline-variant/30 flex flex-col h-full">
          <div className="p-5 border-b border-outline-variant/50 flex justify-between items-center rounded-t-xl">
            <h3 className="text-title-lg text-on-surface">{t("dashboard.topProducts", locale)}</h3>
            <button className="text-on-surface-variant hover:text-primary transition-colors">
              <span className="material-symbols-outlined">more_vert</span>
            </button>
          </div>
          <div className="p-5 flex flex-col gap-4 flex-1">
            {/* Product items */}
            <ProductItem name="Kaos Polos Hitam" sales={124} price="Rp 79k" gradient="from-primary-container to-tertiary-container" />
            <ProductItem name="Tote Bag Canvas" sales={98} price="Rp 65k" gradient="from-secondary-container to-surface-tint" />
            <ProductItem name="Double Wall Glass" sales={75} price="Rp 45k" gradient="from-surface-dim to-primary" />
          </div>
          <div className="p-4 border-t border-outline-variant/30 text-center bg-surface-container-low/30 rounded-b-xl mt-auto">
            <Link href="/products" className="text-label-sm font-label font-semibold text-primary uppercase tracking-widest hover:text-tertiary transition-colors">
              {t("dashboard.viewInventory", locale)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductItem({ name, sales, price, gradient }: { name: string; sales: number; price: string; gradient: string }) {
  return (
    <div className="flex items-center gap-4 group cursor-pointer p-2 -mx-2 rounded-lg hover:bg-surface-container-low transition-colors">
      <div className="w-16 h-16 rounded-lg bg-surface-container-highest overflow-hidden flex-shrink-0 relative">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-80`} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-[15px] leading-tight font-semibold text-on-surface truncate group-hover:text-primary transition-colors">{name}</h4>
        <p className="text-label-sm font-label text-on-surface-variant mt-1">{sales} Sales</p>
      </div>
      <div className="text-right">
        <span className="text-body-md font-semibold text-secondary">{price}</span>
      </div>
    </div>
  );
}
