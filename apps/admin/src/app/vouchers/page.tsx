import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { createVoucherAction, toggleVoucherAction, deleteVoucherAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

interface Voucher {
  id: string;
  tenant_id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_idr: number;
  max_usage: number | null;
  usage_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

async function getVouchers(tenantId: string): Promise<Voucher[]> {
  const res = await fetch(
    `${POSTGREST_URL}/voucher?tenant_id=eq.${tenantId}&select=*&order=created_at.desc`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as Voucher[];
}

function isExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

export default async function VouchersPage() {
  const tenants = await adminListTenants();
  const activeTenant = tenants[0] ?? null;

  if (!activeTenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Voucher & Diskon</h1>
        <p className="mt-4 text-body-md text-on-surface-variant">Belum ada tenant.</p>
      </div>
    );
  }

  const quota = await getTenantQuota(activeTenant.id);

  // Feature gate: voucher only available on plans with voucher feature
  if (!hasFeature(quota.planId, "voucher")) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-headline-md text-on-surface">Voucher & Diskon</h1>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-12 text-center shadow-card">
          <span className="material-symbols-outlined text-[48px] text-outline-variant/50">sell</span>
          <p className="mt-4 text-body-lg text-on-surface font-semibold">Fitur Voucher tidak tersedia</p>
          <p className="mt-2 text-body-md text-on-surface-variant">
            Plan <span className="font-semibold">{quota.plan.name}</span> belum mendukung voucher. Upgrade untuk mengaktifkan fitur ini.
          </p>
          <Link
            href="/billing"
            className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 bg-primary text-on-primary rounded-full text-body-md font-medium hover:bg-tertiary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">upgrade</span>
            Upgrade Plan
          </Link>
        </div>
      </div>
    );
  }

  const vouchers = await getVouchers(activeTenant.id);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface">Voucher & Diskon</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {activeTenant.name} — {vouchers.length} voucher
          </p>
        </div>
      </div>

      {/* Vouchers Table */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
        {vouchers.length === 0 ? (
          <div className="p-12 text-center">
            <span className="material-symbols-outlined text-[48px] text-outline-variant/50">sell</span>
            <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada voucher.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-low">
                  <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Kode</th>
                  <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Diskon</th>
                  <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">Min. Order</th>
                  <th className="text-center px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">Penggunaan</th>
                  <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden lg:table-cell">Kadaluarsa</th>
                  <th className="text-center px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Status</th>
                  <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {vouchers.map((v) => {
                  const expired = isExpired(v.expires_at);
                  const active = v.is_active && !expired;
                  return (
                    <tr key={v.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="text-body-md font-mono font-semibold text-on-surface">{v.code}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-body-md text-on-surface font-medium">
                          {v.discount_type === "percent"
                            ? `${v.discount_value}%`
                            : `Rp ${v.discount_value.toLocaleString("id-ID")}`}
                        </span>
                        <span className="ml-2 text-label-sm font-label text-on-surface-variant">
                          ({v.discount_type === "percent" ? "Persen" : "Tetap"})
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right hidden md:table-cell">
                        <span className="text-body-md text-on-surface-variant">
                          {v.min_order_idr > 0 ? `Rp ${v.min_order_idr.toLocaleString("id-ID")}` : "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center hidden md:table-cell">
                        <span className="text-body-md text-on-surface">
                          {v.usage_count}{v.max_usage ? `/${v.max_usage}` : ""}
                        </span>
                      </td>
                      <td className="px-6 py-4 hidden lg:table-cell">
                        <span className="text-body-md text-on-surface-variant">
                          {v.expires_at
                            ? new Date(v.expires_at).toLocaleDateString("id-ID", { dateStyle: "medium" })
                            : "Tanpa batas"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex px-3 py-1 rounded-full text-label-sm font-label font-medium ${
                          active
                            ? "bg-tertiary-container/20 text-tertiary"
                            : expired
                              ? "bg-error-container/20 text-error"
                              : "bg-surface-container-high text-on-surface-variant"
                        }`}>
                          {expired ? "Expired" : active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <form action={toggleVoucherAction} className="inline">
                            <input type="hidden" name="id" value={v.id} />
                            <input type="hidden" name="is_active" value={String(v.is_active)} />
                            <button
                              type="submit"
                              className="text-primary hover:text-tertiary transition-colors p-1 rounded-lg hover:bg-primary-container/10"
                              title={v.is_active ? "Nonaktifkan" : "Aktifkan"}
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                {v.is_active ? "toggle_on" : "toggle_off"}
                              </span>
                            </button>
                          </form>
                          <form action={deleteVoucherAction} className="inline">
                            <input type="hidden" name="id" value={v.id} />
                            <button
                              type="submit"
                              className="text-error hover:text-on-error-container transition-colors p-1 rounded-lg hover:bg-error-container/20"
                              title="Hapus voucher"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Voucher Form */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">add_circle</span>
          Buat Voucher
        </h2>
        <form action={createVoucherAction} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input type="hidden" name="tenant_id" value={activeTenant.id} />
          <input
            name="code"
            placeholder="Kode Voucher (mis. DISKON20)"
            required
            className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors uppercase"
          />
          <select
            name="discount_type"
            defaultValue="percent"
            className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
          >
            <option value="percent">Persentase (%)</option>
            <option value="fixed">Nominal Tetap (Rp)</option>
          </select>
          <input
            name="discount_value"
            type="number"
            placeholder="Nilai diskon"
            required
            min={1}
            className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
          />
          <input
            name="min_order_idr"
            type="number"
            placeholder="Min. order (Rp, opsional)"
            min={0}
            className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
          />
          <input
            name="max_usage"
            type="number"
            placeholder="Maks. penggunaan (opsional)"
            min={1}
            className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
          />
          <input
            name="expires_at"
            type="date"
            className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
          />
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-primary text-on-primary rounded-full text-body-md font-medium hover:bg-tertiary transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Buat Voucher
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
