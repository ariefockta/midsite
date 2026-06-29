import { getCustomerSession } from "@/lib/customer-session";
import { listActiveVouchers } from "@/lib/insforge";
import { formatRupiah } from "@/lib/utils";

export default async function VouchersPage() {
  const session = await getCustomerSession();
  if (!session) return null;
  const vouchers = await listActiveVouchers(session.tenantId);
  return (
    <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card md:p-7">
      <h1 className="text-headline-sm text-on-surface">Voucher Saya</h1>
      <p className="mt-1 text-body-md text-on-surface-variant">Gunakan kode voucher aktif saat checkout.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {vouchers.length === 0 ? <p className="rounded-xl bg-surface-container-low p-5 text-on-surface-variant">Belum ada voucher aktif.</p> : vouchers.map((v) => (
          <article key={v.code} className="rounded-xl border border-dashed border-secondary/40 bg-secondary-container/10 p-4">
            <p className="font-mono text-title-lg font-bold text-secondary">{v.code}</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">Diskon {v.discount_type === "percent" ? `${v.discount_value}%` : formatRupiah(v.discount_value)}{v.min_purchase_idr > 0 ? ` · Min. ${formatRupiah(v.min_purchase_idr)}` : ""}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
