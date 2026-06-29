import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { adminListOrders, adminFulfillmentStats } from "@/lib/insforge-orders";
import { formatRupiah } from "@/lib/utils";
import OrderListLive from "./live";
import { getLocale } from "@/lib/locale";

const STATUS_STYLES: Record<string, string> = {
  pending_payment: "bg-secondary-container/20 text-secondary",
  paid: "bg-tertiary-container/20 text-tertiary",
  packed: "bg-primary-container/20 text-primary",
  shipped: "bg-inverse-primary/20 text-primary",
  delivered: "bg-tertiary-container/30 text-tertiary",
  cancelled: "bg-surface-container-high text-on-surface-variant",
  refunded: "bg-error-container/20 text-error",
};

interface Props {
  searchParams: Promise<{ tenant?: string }>;
}

export default async function OrdersPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tenants = await adminListTenants();
  const locale = await getLocale();
  const en = locale === "en";
  const activeTenant = tenants.find((t) => t.id === sp.tenant) ?? tenants[0] ?? null;

  if (!activeTenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">{en ? "Orders" : "Pesanan"}</h1>
        <p className="mt-4 text-body-md text-on-surface-variant">{en ? "No tenant found." : "Belum ada tenant."}</p>
      </div>
    );
  }

  const orders = await adminListOrders(activeTenant.id);
  const stats = await adminFulfillmentStats(activeTenant.id);
  const quota = await getTenantQuota(activeTenant.id);
  const canExportCsv = hasFeature(quota.planId, "exportCsv");

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface">{en ? "Orders" : "Pesanan"}</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {activeTenant.name} · {orders.length} {en ? "orders" : "pesanan"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {canExportCsv ? (
            <a
              href={`/api/orders/export?tenant_id=${activeTenant.id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-outline-variant text-body-md text-on-surface-variant hover:border-primary hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              {en ? "Export CSV" : "Export CSV"}
            </a>
          ) : (
            <span
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-outline-variant/50 text-body-md text-on-surface-variant/50 cursor-not-allowed"
              title="Upgrade ke Pro untuk export CSV"
            >
              <span className="material-symbols-outlined text-[18px]">lock</span>
              Export CSV
            </span>
          )}
          <OrderListLive tenantId={activeTenant.id} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MiniStat icon="schedule" label="Pending" value={stats.pending} />
        <MiniStat icon="check_circle" label="Paid" value={stats.paid} />
        <MiniStat icon="receipt_long" label="Total" value={stats.total} />
        <MiniStat icon="payments" label="Gross" value={formatCompact(stats.grossIdr)} />
      </div>

      {/* Orders Table */}
      {orders.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-12 text-center shadow-card">
          <span className="material-symbols-outlined text-[48px] text-outline-variant/50">receipt_long</span>
          <p className="mt-4 text-body-lg text-on-surface-variant">{en ? "No orders yet." : "Belum ada pesanan masuk."}</p>
          <a
            href={`http://${activeTenant.subdomain}.localhost:3000`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-primary font-semibold text-body-md hover:underline"
          >
            {en ? "Open storefront to simulate an order" : "Buka storefront untuk simulasi order"}
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          </a>
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant/30">
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                  Order
                </th>
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">
                  {en ? "Customer" : "Pelanggan"}
                </th>
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                  Status
                </th>
                <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                  Total
                </th>
                <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">
                  {en ? "Time" : "Waktu"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-6 py-4">
                    <Link
                      href={`/orders/${o.id}` as never}
                      className="text-body-md font-semibold text-primary hover:underline font-mono"
                    >
                      #{o.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell">
                    <p className="text-body-md text-on-surface">{o.customer_name || "-"}</p>
                    <p className="text-label-sm font-label text-on-surface-variant">{o.customer_email}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-label font-medium ${
                        STATUS_STYLES[o.status] ?? "bg-surface-container-high text-on-surface-variant"
                      }`}
                    >
                      {o.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-body-md font-semibold text-on-surface">
                      {formatRupiah(o.total_idr)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-body-md text-on-surface-variant hidden md:table-cell">
                    {new Date(o.created_at).toLocaleString(en ? "en-US" : "id-ID", { dateStyle: "short", timeStyle: "short" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MiniStat({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 p-4 shadow-card">
      <div className="flex items-center gap-2 mb-2">
        <span className="material-symbols-outlined text-primary text-[18px]">{icon}</span>
        <span className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-title-lg text-on-surface font-bold">{value}</p>
    </div>
  );
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `Rp ${(n / 1_000).toFixed(0)}K`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}
