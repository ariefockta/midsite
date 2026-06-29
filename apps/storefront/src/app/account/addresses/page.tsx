import { getCustomerSession } from "@/lib/customer-session";
import { addCustomerAddress, deleteCustomerAddress, setPrimaryAddress } from "../actions";
import { AddressRegionFields } from "@/components/address-region-fields";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export default async function AddressesPage() {
  const session = await getCustomerSession();
  if (!session) return null;
  const res = await fetch(`${POSTGREST_URL}/address?tenant_id=eq.${session.tenantId}&customer_id=eq.${session.id}&select=*&order=is_primary.desc,created_at.desc`, { headers: serviceHeaders(), cache: "no-store" });
  const addresses = res.ok ? await res.json() as Array<{ id: string; label: string; recipient: string; phone: string; address_line: string; province: string; city: string; district: string; village: string; postal_code: string; is_primary: boolean }> : [];

  return (
    <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card md:p-7">
      <h1 className="text-headline-sm text-on-surface">Alamat</h1>
      <p className="mt-1 text-body-md text-on-surface-variant">Simpan dan pilih alamat utama untuk checkout.</p>
      {addresses.length > 0 && <div className="mt-6 grid gap-3 md:grid-cols-2">{addresses.map((a) => (
        <article key={a.id} className="rounded-xl border border-outline-variant/30 bg-surface-container-low p-4">
          <div className="flex justify-between gap-3"><div><p className="text-label-sm font-bold uppercase text-primary">{a.label}</p><p className="font-semibold">{a.recipient}</p></div>{a.is_primary && <span className="h-fit rounded-full bg-primary/10 px-2 py-1 text-label-sm text-primary">Utama</span>}</div>
          <p className="mt-2 text-body-sm text-on-surface-variant">{a.phone}</p>
          <p className="mt-1 text-body-sm text-on-surface-variant">{[a.address_line, a.village, a.district, a.city, a.province, a.postal_code].filter(Boolean).join(", ")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {!a.is_primary && <form action={setPrimaryAddress}><input type="hidden" name="address_id" value={a.id} /><button className="text-label-sm font-semibold text-primary">Jadikan utama</button></form>}
            <form action={deleteCustomerAddress}>
              <input type="hidden" name="address_id" value={a.id} />
              <button className="inline-flex items-center gap-1 text-label-sm font-semibold text-error">
                <span className="material-symbols-outlined text-[17px]">delete</span>
                Hapus
              </button>
            </form>
          </div>
        </article>
      ))}</div>}
      <form action={addCustomerAddress} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <input name="label" required placeholder="Label alamat" className="rounded-xl border border-outline-variant px-4 py-3" />
        <input name="recipient" required placeholder="Nama penerima" className="rounded-xl border border-outline-variant px-4 py-3" />
        <input name="phone" required placeholder="Nomor telepon" className="rounded-xl border border-outline-variant px-4 py-3" />
        <textarea name="address_line" required rows={3} placeholder="Alamat lengkap" className="rounded-xl border border-outline-variant px-4 py-3 sm:col-span-2" />
        <div className="sm:col-span-2"><AddressRegionFields /></div>
        <label className="flex items-center gap-2 text-body-md text-on-surface-variant"><input type="checkbox" name="is_primary" className="accent-primary" /> Jadikan alamat utama</label>
        <div className="sm:col-span-2"><button className="rounded-full bg-primary px-6 py-3 font-semibold text-on-primary">Tambah Alamat</button></div>
      </form>
    </section>
  );
}
