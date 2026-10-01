// Merchant Balance & Withdrawal page
import { adminListTenants } from "@/lib/insforge";
import { formatRupiah } from "@/lib/utils";
import { requestWithdrawalAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function svcHeaders(): HeadersInit {
  return { "Content-Type": "application/json", ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}) };
}

interface Withdrawal { id: string; amount_idr: number; status: string; requested_at: string; processed_at: string | null; bank_name: string; }

export default async function BalancePage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];
  if (!tenant) return <p>Belum ada tenant.</p>;

  // Get delivered orders total
  const ordersRes = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${tenant.id}&status=eq.delivered&select=total_idr`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  const orders = ordersRes.ok ? await ordersRes.json() : [];
  const gmv = orders.reduce((s: number, o: { total_idr: number }) => s + o.total_idr, 0);

  // Get withdrawals
  const wRes = await fetch(
    `${POSTGREST_URL}/withdrawal?tenant_id=eq.${tenant.id}&select=*&order=requested_at.desc`,
    { headers: svcHeaders(), cache: "no-store" },
  );
  const withdrawals: Withdrawal[] = wRes.ok ? await wRes.json() : [];
  const completedTotal = withdrawals.filter((w) => w.status === "completed").reduce((s, w) => s + w.amount_idr, 0);
  const pendingTotal = withdrawals.filter((w) => w.status === "pending").reduce((s, w) => s + w.amount_idr, 0);
  const available = gmv - completedTotal - pendingTotal;

  // Get tenant bank info
  const tenantRes = await fetch(`${POSTGREST_URL}/tenant?id=eq.${tenant.id}&select=bank_name,bank_account,bank_holder`, { headers: svcHeaders(), cache: "no-store" });
  const tenantData = tenantRes.ok ? (await tenantRes.json())[0] : {};

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Saldo</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Kelola saldo dan pencairan dana penjualan.</p>
      </div>

      {/* Balance cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Saldo Tersedia</p>
          <p className="text-headline-md text-primary font-bold mt-2">{formatRupiah(available)}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Sudah Dicairkan</p>
          <p className="text-headline-md text-tertiary font-bold mt-2">{formatRupiah(completedTotal)}</p>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Pending</p>
          <p className="text-headline-md text-secondary font-bold mt-2">{formatRupiah(pendingTotal)}</p>
        </div>
      </div>

      {/* Request withdrawal form */}
      {available >= 50000 && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">account_balance</span>
            Ajukan Pencairan
          </h2>
          <form action={requestWithdrawalAction} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input type="hidden" name="tenant_id" value={tenant.id} />
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Jumlah (min Rp 50.000)</label>
              <input name="amount" type="number" required min={50000} max={available} defaultValue={available} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant text-body-md focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Nama Bank</label>
              <input name="bank_name" required defaultValue={tenantData.bank_name ?? ""} placeholder="BCA, BNI, Mandiri..." className="w-full px-4 py-2.5 rounded-xl border border-outline-variant text-body-md focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Nomor Rekening</label>
              <input name="bank_account" required defaultValue={tenantData.bank_account ?? ""} placeholder="1234567890" className="w-full px-4 py-2.5 rounded-xl border border-outline-variant text-body-md focus:outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-label-sm text-on-surface-variant block mb-1">Atas Nama</label>
              <input name="bank_holder" required defaultValue={tenantData.bank_holder ?? ""} placeholder="Nama pemilik rekening" className="w-full px-4 py-2.5 rounded-xl border border-outline-variant text-body-md focus:outline-none focus:border-primary" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="px-6 py-2.5 bg-primary text-on-primary rounded-full text-body-md font-semibold hover:bg-primary-container transition-colors">
                Ajukan Pencairan
              </button>
            </div>
          </form>
        </div>
      )}

      {available < 50000 && available > 0 && (
        <p className="text-body-md text-on-surface-variant">Minimum pencairan Rp 50.000. Saldo Anda saat ini belum mencukupi.</p>
      )}

      {/* Withdrawal history */}
      {withdrawals.length > 0 && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant/20">
            <h2 className="text-title-md text-on-surface font-semibold">Riwayat Pencairan</h2>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant/20 bg-surface-container-low">
                <th className="text-left px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Tanggal</th>
                <th className="text-right px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Jumlah</th>
                <th className="text-left px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Bank</th>
                <th className="text-left px-6 py-3 text-label-sm font-semibold text-on-surface-variant">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {withdrawals.map((w) => (
                <tr key={w.id}>
                  <td className="px-6 py-3 text-body-md text-on-surface-variant">{new Date(w.requested_at).toLocaleDateString("id-ID")}</td>
                  <td className="px-6 py-3 text-right text-body-md font-semibold text-on-surface">{formatRupiah(w.amount_idr)}</td>
                  <td className="px-6 py-3 text-body-md text-on-surface-variant">{w.bank_name}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-label-sm font-semibold ${
                      w.status === "completed" ? "bg-tertiary-container/20 text-tertiary"
                      : w.status === "pending" ? "bg-secondary-container/20 text-secondary"
                      : w.status === "rejected" ? "bg-error-container/20 text-error"
                      : "bg-surface-container text-on-surface-variant"
                    }`}>
                      {w.status === "completed" ? "Selesai" : w.status === "pending" ? "Diproses" : w.status === "rejected" ? "Ditolak" : w.status}
                    </span>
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
