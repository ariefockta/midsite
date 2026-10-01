// Dashboard — real data from PostgREST
import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { adminRecentOrders, adminFulfillmentStats, adminProductCount, adminTopProducts } from "@/lib/insforge-orders";
import { formatRupiah } from "@/lib/utils";
import { getLocale } from "@/lib/locale";
import { serviceHeaders } from "@/lib/postgrest-service";
import { getPlanById, normalizePlanId } from "@midsite/shared/plans";
import { t } from "@midsite/shared/i18n";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function getLatestSubscription(tenantId: string) {
  const response = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&select=plan_code,status&order=created_at.desc&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return null;
  const rows = await response.json() as Array<{ plan_code?: string; status?: string }>;
  return rows[0] ?? null;
}

export default async function DashboardPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];
  const locale = await getLocale();

  // Fetch real stats from PostgREST
  const stats = tenant ? await adminFulfillmentStats(tenant.id) : null;
  const orders = tenant ? await adminRecentOrders(tenant.id, 5) : [];
  const productCount = tenant ? await adminProductCount(tenant.id) : 0;
  const topProducts = tenant ? await adminTopProducts(tenant.id, 5) : [];
  const subscription = tenant ? await getLatestSubscription(tenant.id) : null;
  const currentPlan = getPlanById(normalizePlanId(subscription?.plan_code ?? "starter"));
  const statusLabel = subscription?.status === "pending_payment"
    ? "Menunggu Pembayaran"
    : subscription?.status === "active"
      ? "Paket Aktif"
      : "Belum Aktif";

  return (
    <div className="max-w-container mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-headline-md text-on-surface">{t("dashboard.overview", locale)}</h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-label-sm font-label bg-tertiary-container/20 text-tertiary border border-tertiary/20 shadow-sm">
              <span className="w-1.5 h-1.5 bg-tertiary rounded-full mr-1.5 animate-pulse" />
              {currentPlan.name} — {statusLabel}
            </span>
          </div>
          <p className="text-body-md text-on-surface-variant mt-1">{t("dashboard.subtitle", locale)}</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface bg-surface-container-lowest hover:bg-surface-container flex items-center gap-2 text-body-md font-semibold transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">calendar_today</span>
            {t("dashboard.last7days", locale)}
          </button>
          <Link href="/analytics" className="px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container flex items-center gap-2 text-body-md font-semibold transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">download</span>
            {t("dashboard.export", locale)}
          </Link>
        </div>
      </div>

      {/* Metrics Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter mb-gutter">
        {/* Card 1: Total Revenue */}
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
        </div>

        {/* Card 3: Total Products */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30 flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-body-md text-on-surface-variant mb-1">{t("dashboard.totalProducts", locale)}</p>
              <h3 className="text-headline-md text-on-surface">{productCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">inventory_2</span>
            </div>
          </div>
        </div>

        {/* Card 4: Paid Orders */}
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30 flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-body-md text-on-surface-variant mb-1">{t("dashboard.paidOrders", locale)}</p>
              <h3 className="text-headline-md text-on-surface">{stats?.paid ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-tertiary-container/20 flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined">check_circle</span>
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
                  <th className="p-4 font-medium">{t("orders.orderId", locale)}</th>
                  <th className="p-4 font-medium">{t("orders.customer", locale)}</th>
                  <th className="p-4 font-medium">{t("orders.date", locale)}</th>
                  <th className="p-4 font-medium">{t("orders.amount", locale)}</th>
                  <th className="p-4 font-medium">{t("orders.status", locale)}</th>
                </tr>
              </thead>
              <tbody className="text-body-md text-on-surface">
                {orders.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-on-surface-variant">{t("general.noData", locale)}</td></tr>
                ) : orders.map((o, idx) => {
                  const initials = (o.customer_name || o.customer_email || "??").slice(0, 2).toUpperCase();
                  const colors = ["bg-primary-container text-on-primary-container", "bg-secondary-container text-on-secondary-container", "bg-tertiary-container text-on-tertiary-container", "bg-error-container text-on-error-container"];
                  const statusStyles: Record<string, string> = {
                    paid: "bg-tertiary/10 text-tertiary",
                    pending_payment: "bg-surface-container-highest text-on-surface-variant",
                    shipped: "bg-primary/10 text-primary",
                    cancelled: "bg-error/10 text-error",
                    delivered: "bg-tertiary/10 text-tertiary",
                    packed: "bg-secondary/10 text-secondary",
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
                      <td className="p-4 text-on-surface-variant">{new Date(o.created_at).toLocaleDateString(locale === "en" ? "en-US" : "id-ID")}</td>
                      <td className="p-4 font-medium">{formatRupiah(o.total_idr)}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-label-sm font-label font-semibold uppercase tracking-wider ${statusStyles[o.status] ?? "bg-surface-container-high text-on-surface-variant"}`}>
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
          </div>
          <div className="p-5 flex flex-col gap-4 flex-1">
            {topProducts.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-8">{t("general.noData", locale)}</p>
            ) : (
              topProducts.map((product, idx) => (
                <TopProductItem
                  key={product.product_id}
                  name={product.title}
                  sales={product.order_count}
                  revenue={formatRupiah(product.revenue_idr)}
                  index={idx}
                />
              ))
            )}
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

function TopProductItem({ name, sales, revenue, index }: { name: string; sales: number; revenue: string; index: number }) {
  const gradients = [
    "from-primary-container to-tertiary-container",
    "from-secondary-container to-surface-tint",
    "from-surface-dim to-primary",
    "from-tertiary-container to-primary-container",
    "from-primary to-secondary-container",
  ];
  return (
    <div className="flex items-center gap-4 group cursor-pointer p-2 -mx-2 rounded-lg hover:bg-surface-container-low transition-colors">
      <div className="w-16 h-16 rounded-lg bg-surface-container-highest overflow-hidden flex-shrink-0 relative">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradients[index % gradients.length]} opacity-80`} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-body-md leading-tight font-semibold text-on-surface truncate group-hover:text-primary transition-colors">{name}</h4>
        <p className="text-label-sm font-label text-on-surface-variant mt-1">{sales} sold</p>
      </div>
      <div className="text-right">
        <span className="text-body-md font-semibold text-secondary">{revenue}</span>
      </div>
    </div>
  );
}
