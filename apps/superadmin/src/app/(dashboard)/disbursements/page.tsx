// Super Admin — Disbursement / Saldo Tenant
import { processWithdrawalAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Tenant { id: string; name: string; subdomain: string; }
interface Order { total_idr: number; status: string; tenant_id: string; }
interface Withdrawal { id: string; tenant_id: string; amount_idr: number; status: string; requested_at: string; bank_name: string; bank_account: string; bank_holder: string; }

async function fetchTenants(): Promise<Tenant[]> {
  const r = await fetch(`${POSTGREST_URL}/tenant?select=id,name,subdomain&order=name.asc`, { cache: "no-store" });
  return r.ok ? r.json() : [];
}

async function fetchDeliveredOrders(): Promise<Order[]> {
  const r = await fetch(`${POSTGREST_URL}/order?status=eq.delivered&select=total_idr,status,tenant_id`, { cache: "no-store" });
  return r.ok ? r.json() : [];
}

async function fetchWithdrawals(): Promise<Withdrawal[]> {
  const r = await fetch(`${POSTGREST_URL}/withdrawal?select=*&order=requested_at.desc`, { cache: "no-store" });
  return r.ok ? r.json() : [];
}

function formatRupiah(n: number) { return `Rp ${n.toLocaleString("id-ID")}`; }

export default async function DisbursementsPage() {
  const [tenants, orders, withdrawals] = await Promise.all([fetchTenants(), fetchDeliveredOrders(), fetchWithdrawals()]);

  // Calculate saldo per tenant
  const tenantBalances = tenants.map((t) => {
    const gmv = orders.filter((o) => o.tenant_id === t.id).reduce((sum, o) => sum + o.total_idr, 0);
    const withdrawn = withdrawals.filter((w) => w.tenant_id === t.id && w.status === "completed").reduce((sum, w) => sum + w.amount_idr, 0);
    const pending = withdrawals.filter((w) => w.tenant_id === t.id && w.status === "pending").reduce((sum, w) => sum + w.amount_idr, 0);
    return { ...t, gmv, withdrawn, pending, available: gmv - withdrawn - pending };
  });

  const pendingWithdrawals = withdrawals.filter((w) => w.status === "pending");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-headline-md text-on-surface font-bold">Disbursement</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Kelola saldo dan pencairan merchant</p>
      </div>

      {/* Pending Withdrawals */}
      {pendingWithdrawals.length > 0 && (
        <section className="bg-secondary-container/10 rounded-2xl border border-secondary/20 p-6">
          <h2 className="text-title-md text-secondary font-semibold mb-4">
            Permintaan Pencairan ({pendingWithdrawals.length})
          </h2>
          <div className="space-y-3">
            {pendingWithdrawals.map((w) => {
              const tenant = tenants.find((t) => t.id === w.tenant_id);
              return (
                <div key={w.id} className="flex items-center justify-between p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                  <div>
                    <p className="text-body-md font-semibold text-on-surface">{tenant?.name ?? "—"}</p>
                    <p className="text-label-sm text-on-surface-variant">
                      {w.bank_name} • {w.bank_account} • {w.bank_holder}
                    </p>
                    <p className="text-label-sm text-on-surface-variant">
                      {new Date(w.requested_at).toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-title-md font-bold text-secondary">{formatRupiah(w.amount_idr)}</span>
                    <form action={processWithdrawalAction}>
                      <input type="hidden" name="id" value={w.id} />
                      <input type="hidden" name="action" value="completed" />
                      <button type="submit" className="px-4 py-2 bg-tertiary text-on-tertiary rounded-full text-label-lg font-semibold hover:bg-tertiary/90">
                        Tandai Selesai
                      </button>
                    </form>
                    <form action={processWithdrawalAction}>
                      <input type="hidden" name="id" value={w.id} />
                      <input type="hidden" name="action" value="rejected" />
                      <button type="submit" className="px-4 py-2 border border-error text-error rounded-full text-label-lg font-semibold hover:bg-error-container/10">
                        Tolak
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tenant Balances */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-outline-variant/20">
          <h2 className="text-title-md text-on-surface font-semibold">Saldo Merchant</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-outline-variant/20 bg-surface-container-low">
              <th className="text-left px-6 py-3 text-label-sm font-semibold text-on-surface-variant">MERCHANT</th>
              <th className="text-right px-6 py-3 text-label-sm font-semibold text-on-surface-variant">GMV (Delivered)</th>
              <th className="text-right px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Sudah Cair</th>
              <th className="text-right px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Pending</th>
              <th className="text-right px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Saldo Tersedia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {tenantBalances.map((t) => (
              <tr key={t.id} className="hover:bg-surface-container-low/50">
                <td className="px-6 py-3">
                  <p className="text-body-md font-medium text-on-surface">{t.name}</p>
                  <p className="text-label-sm text-on-surface-variant">{t.subdomain}.midsite.id</p>
                </td>
                <td className="px-6 py-3 text-right text-body-md text-on-surface">{formatRupiah(t.gmv)}</td>
                <td className="px-6 py-3 text-right text-body-md text-tertiary">{formatRupiah(t.withdrawn)}</td>
                <td className="px-6 py-3 text-right text-body-md text-secondary">{formatRupiah(t.pending)}</td>
                <td className="px-6 py-3 text-right text-body-md font-bold text-on-surface">{formatRupiah(t.available)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
