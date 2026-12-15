// Dashboard — real data from PostgREST
import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import {
  adminRecentOrders,
  adminFulfillmentStats,
  adminProductCount,
  adminTopProducts,
  dashboardRangeStart,
  parseDashboardRange,
} from "@/lib/insforge-orders";
import { formatRupiah } from "@/lib/utils";
import { getLocale } from "@/lib/locale";
import { serviceHeaders } from "@/lib/postgrest-service";
import { getPlanById, normalizePlanId } from "@midsite/shared/plans";
import { t } from "@midsite/shared/i18n";
import { DashboardPeriodFilter } from "./dashboard-period-filter";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function getLatestSubscription(tenantId: string) {
  const response = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(tenantId)}&select=plan_code,status&order=created_at.desc&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) throw new Error(`Dashboard subscription request failed (${response.status})`);
  const rows = await response.json() as Array<{ plan_code?: string; status?: string }>;
  if (!Array.isArray(rows)) throw new Error("Dashboard subscription response is invalid");
  return rows[0] ?? null;
}

type LoadResult<T> = { ok: true; data: T } | { ok: false };

async function load<T>(promise: Promise<T>): Promise<LoadResult<T>> {
  try {
    return { ok: true, data: await promise };
  } catch {
    return { ok: false };
  }
}

function DashboardRetry({ label, range }: { label: string; range: number }) {
  return (
    <form action="/" method="get" className="mt-2">
      <input type="hidden" name="range" value={range} />
      <button type="submit" className="text-body-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {label}
      </button>
    </form>
  );
}

interface DashboardProps {
  searchParams: Promise<{ range?: string | string[] }>;
}

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const sp = await searchParams;
  const [tenantResult, locale] = await Promise.all([load(adminListTenants()), getLocale()]);
  if (!tenantResult.ok) {
    return (
      <div className="max-w-lg rounded-xl border border-error/30 bg-surface-container-lowest p-6" role="alert">
        <h2 className="text-title-lg text-on-surface">{t("dashboard.tenantUnavailable", locale)}</h2>
        <DashboardRetry label={t("dashboard.retry", locale)} range={7} />
      </div>
    );
  }
  const tenants = tenantResult.data;
  const tenant = tenants[0];
  if (!tenant) {
    return (
      <div className="max-w-lg rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-6" role="status">
        <h2 className="text-title-lg text-on-surface">{t("dashboard.noStore", locale)}</h2>
        <Link href="/onboarding" className="mt-4 inline-flex rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          {t("dashboard.createStore", locale)}
        </Link>
      </div>
    );
  }

  const subscriptionResult = await load(getLatestSubscription(tenant.id));
  const subscription = subscriptionResult.ok ? subscriptionResult.data : null;
  const currentPlan = getPlanById(normalizePlanId(subscription?.plan_code ?? "starter"));
  const advancedAnalytics = currentPlan.features.advancedAnalytics;
  const range = parseDashboardRange(sp.range, advancedAnalytics);
  const since = new Date(dashboardRangeStart(range));
  const [statsResult, ordersResult, productCountResult, topProductsResult] = await Promise.all([
    load(adminFulfillmentStats(tenant.id, { since, strict: true })),
    load(adminRecentOrders(tenant.id, 5, { since, strict: true })),
    load(adminProductCount(tenant.id, { strict: true })),
    load(adminTopProducts(tenant.id, 5, { strict: true })),
  ]);
  const stats = statsResult.ok ? statsResult.data : null;
  const orders = ordersResult.ok ? ordersResult.data : [];
  const productCount = productCountResult.ok ? productCountResult.data : null;
  const topProducts = topProductsResult.ok ? topProductsResult.data : [];
  const summaryError = !statsResult.ok || !productCountResult.ok || !subscriptionResult.ok;
  const statusLabel = !subscriptionResult.ok
    ? t("dashboard.subscriptionUnavailable", locale)
    : subscription?.status === "pending_payment"
      ? t("dashboard.planPending", locale)
      : subscription?.status === "active"
        ? t("dashboard.planActive", locale)
        : t("dashboard.planInactive", locale);
  const statusDotClass = !subscriptionResult.ok
    ? "bg-outline"
    : subscription?.status === "active"
      ? "bg-tertiary"
      : subscription?.status === "pending_payment"
        ? "bg-secondary"
        : "bg-outline";
  const statusBadgeClass = !subscriptionResult.ok
    ? "bg-surface-container text-on-surface-variant border-outline-variant"
    : subscription?.status === "active"
      ? "bg-tertiary-container/20 text-tertiary border-tertiary/20"
      : subscription?.status === "pending_payment"
        ? "bg-secondary-container/20 text-secondary border-secondary/20"
        : "bg-surface-container text-on-surface-variant border-outline-variant";
  const periodOptions = advancedAnalytics ? [7, 14, 30, 90] as const : [7] as const;
  const periodRanges = periodOptions.map((days) => ({
    days,
    label: locale === "en" ? `Last ${days} days` : `${days} hari terakhir`,
  }));

  return (
    <div className="max-w-container mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-headline-md text-on-surface">{t("dashboard.overview", locale)}</h2>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-label-sm font-label border ${statusBadgeClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${statusDotClass}`} aria-hidden="true" />
              {subscriptionResult.ok ? `${currentPlan.name} — ${statusLabel}` : statusLabel}
            </span>
          </div>
          <p className="text-body-md text-on-surface-variant mt-1">{t("dashboard.subtitle", locale)}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/analytics" className="px-5 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container flex items-center gap-2 text-body-md font-semibold transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span className="material-symbols-outlined text-[18px]">analytics</span>
            {t("nav.analytics", locale)}
          </Link>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-title-lg text-on-surface">{t("dashboard.salesSummary", locale)}</h3>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {t("dashboard.periodScope", locale)}: {range} {t("dashboard.days", locale)}
          </p>
        </div>
        <DashboardPeriodFilter
          days={range}
          ranges={periodRanges}
          label={t("dashboard.periodLabel", locale)}
          applyLabel={t("dashboard.applyPeriod", locale)}
          updatingLabel={t("dashboard.updatingPeriod", locale)}
        />
      </div>

      {/* The selected period applies to sales totals and recent orders only. */}
      {summaryError && (
        <div className="mb-3 rounded-lg border border-error/30 bg-error-container/10 px-4 py-3 text-body-sm text-error" role="alert">
          {t("dashboard.dataUnavailable", locale)}
          <DashboardRetry label={t("dashboard.retry", locale)} range={range} />
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter mb-gutter">
        <DashboardMetric
          label={t("dashboard.totalSales", locale)}
          value={stats ? formatRupiah(stats.grossIdr) : "—"}
          description={t("dashboard.salesDefinition", locale)}
          icon="payments"
          error={!statsResult.ok}
          errorLabel={t("dashboard.dataUnavailable", locale)}
        />
        <DashboardMetric
          label={t("dashboard.totalOrders", locale)}
          value={stats ? String(stats.total) : "—"}
          description={t("dashboard.ordersDefinition", locale)}
          icon="local_mall"
          error={!statsResult.ok}
          errorLabel={t("dashboard.dataUnavailable", locale)}
        />
        <DashboardMetric
          label={t("dashboard.totalProducts", locale)}
          value={productCount === null ? "—" : String(productCount)}
          description={t("dashboard.productsDefinition", locale)}
          icon="inventory_2"
          error={!productCountResult.ok}
          errorLabel={t("dashboard.dataUnavailable", locale)}
        />
        <DashboardMetric
          label={t("dashboard.paidOrders", locale)}
          value={stats ? String(stats.paid) : "—"}
          description={t("dashboard.paidDefinition", locale)}
          icon="check_circle"
          error={!statsResult.ok}
          errorLabel={t("dashboard.dataUnavailable", locale)}
        />
      </div>

      {/* Lower Section: Recent Orders (2/3) + Top Products (1/3) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
        {/* Recent Orders Table */}
        <div className="xl:col-span-2 bg-surface-container-lowest rounded-xl shadow-card border border-outline-variant/30 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-outline-variant/50 flex justify-between items-center">
            <div>
              <h3 className="text-title-lg text-on-surface">{t("dashboard.recentOrders", locale)}</h3>
              <p className="mt-1 text-body-sm text-on-surface-variant">{t("dashboard.recentOrdersScope", locale)} · {range} {t("dashboard.days", locale)}</p>
            </div>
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
                {!ordersResult.ok ? (
                  <tr><td colSpan={5} className="p-8 text-center text-error" role="alert">
                    {t("dashboard.ordersUnavailable", locale)}
                    <DashboardRetry label={t("dashboard.retry", locale)} range={range} />
                  </td></tr>
                ) : orders.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-on-surface-variant">{t("general.noData", locale)}</td></tr>
                ) : orders.map((o, idx) => {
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
                        <div className="min-w-0">
                          <p className="truncate">{o.customer_name || o.customer_email || "—"}</p>
                          {o.customer_name && <p className="truncate text-label-sm text-on-surface-variant">{o.customer_email}</p>}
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
            <div>
              <h3 className="text-title-lg text-on-surface">{t("dashboard.topProducts", locale)}</h3>
              <p className="mt-1 text-body-sm text-on-surface-variant">{t("dashboard.topProductsScope", locale)}</p>
            </div>
          </div>
          <div className="p-5 flex flex-col gap-4 flex-1">
            {!topProductsResult.ok ? (
              <div className="py-8 text-center text-error" role="alert">
                <p>{t("dashboard.productsUnavailable", locale)}</p>
                <DashboardRetry label={t("dashboard.retry", locale)} range={range} />
              </div>
            ) : topProducts.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-8">{t("general.noData", locale)}</p>
            ) : (
              topProducts.map((product) => (
                <TopProductItem
                  key={product.product_id}
                  name={product.title}
                  sales={product.order_count}
                  revenue={formatRupiah(product.revenue_idr)}
                  unitsSoldLabel={t("dashboard.unitsSold", locale)}
                  locale={locale}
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

function DashboardMetric({
  label,
  value,
  description,
  icon,
  error,
  errorLabel,
}: {
  label: string;
  value: string;
  description: string;
  icon: string;
  error: boolean;
  errorLabel: string;
}) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-5 shadow-card border border-outline-variant/30">
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <p className="text-body-md text-on-surface-variant mb-1">{label}</p>
          <p className="text-headline-md text-on-surface">{value}</p>
        </div>
        <div className="w-10 h-10 shrink-0 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
          <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>
        </div>
      </div>
      <div className="mt-3 min-h-12 text-body-sm text-on-surface-variant">
        {error ? (
          <span className="text-error">{errorLabel}</span>
        ) : description}
      </div>
    </div>
  );
}

function TopProductItem({ name, sales, revenue, unitsSoldLabel, locale }: {
  name: string;
  sales: number;
  revenue: string;
  unitsSoldLabel: string;
  locale: "id" | "en";
}) {
  return (
    <div className="flex items-center gap-4 py-2">
      <div className="w-14 h-14 rounded-lg bg-surface-container-low flex-shrink-0 flex items-center justify-center text-on-surface-variant">
        <span className="material-symbols-outlined" aria-hidden="true">inventory_2</span>
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-body-md leading-tight font-semibold text-on-surface truncate">{name}</h4>
        <p className="text-label-sm font-label text-on-surface-variant mt-1">{sales.toLocaleString(locale === "en" ? "en-US" : "id-ID")} {unitsSoldLabel}</p>
      </div>
      <div className="text-right">
        <span className="text-body-md font-semibold text-secondary">{revenue}</span>
      </div>
    </div>
  );
}
