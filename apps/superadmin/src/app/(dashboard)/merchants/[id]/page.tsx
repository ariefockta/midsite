import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlanById, PLANS } from "@midsite/shared/plans";
import { formatRupiah } from "@/lib/utils";
import { serviceHeaders } from "@/lib/postgrest";
import { changeMerchantPlanAction, extendMerchantSubscriptionAction, updateMerchantSubscriptionAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export default async function MerchantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tenantRes, subRes, membersRes, txRes, invoicesRes, customersRes, ordersRes, productsRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/tenant?id=eq.${encodeURIComponent(id)}&select=*&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/subscription?tenant_id=eq.${encodeURIComponent(id)}&select=*&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/user_membership?tenant_id=eq.${encodeURIComponent(id)}&select=id,user_id,display_name,email,phone,role,status,created_at&order=role.asc,created_at.asc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/billing_transaction?tenant_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.desc&limit=20`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/invoice?tenant_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.desc&limit=20`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/customer?tenant_id=eq.${encodeURIComponent(id)}&select=id,name,email,phone,created_at&order=created_at.desc&limit=20`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(id)}&select=id,customer_email,total_idr,status,created_at&order=created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/product?tenant_id=eq.${encodeURIComponent(id)}&select=id,status`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const tenant = tenantRes.ok ? (await tenantRes.json())[0] : null;
  if (!tenant) notFound();
  const subscription = subRes.ok ? (await subRes.json())[0] : null;
  const members = membersRes.ok ? await membersRes.json() : [];
  const transactions = txRes.ok ? await txRes.json() : [];
  const invoices = invoicesRes.ok ? await invoicesRes.json() : [];
  const customers = customersRes.ok ? await customersRes.json() : [];
  const orders = ordersRes.ok ? await ordersRes.json() : [];
  const products = productsRes.ok ? await productsRes.json() : [];
  const currentPlan = getPlanById(subscription?.plan_code ?? "starter");
  const owner = members.find((member: { role: string }) => member.role === "owner");
  const revenue = orders.filter((order: { status: string }) => !["cancelled", "refunded"].includes(order.status)).reduce((sum: number, order: { total_idr: number }) => sum + Number(order.total_idr ?? 0), 0);
  const orderStats = new Map<string, { count: number; total: number }>();
  for (const order of orders as Array<{ customer_email: string; total_idr: number; status: string }>) {
    const key = order.customer_email.toLowerCase();
    const current = orderStats.get(key) ?? { count: 0, total: 0 };
    orderStats.set(key, { count: current.count + 1, total: current.total + (!["cancelled", "refunded"].includes(order.status) ? Number(order.total_idr ?? 0) : 0) });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/merchants" className="text-body-md text-primary hover:underline">← Kembali</Link>
          <h1 className="mt-2 text-headline-md font-bold text-on-surface">{tenant.name}</h1>
          <p className="text-body-md text-on-surface-variant">{tenant.subdomain}.midsite.id · {tenant.id}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`http://${tenant.subdomain}.localhost:3000`} target="_blank" rel="noreferrer" className="rounded-xl border border-outline-variant/40 px-4 py-2 text-body-md font-semibold text-on-surface-variant">Buka Storefront</a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Paket" value={currentPlan.name} />
        <Metric label="Status Langganan" value={subscription?.status ?? "tidak ada"} />
        <Metric label="Pelanggan" value={String(customers.length)} />
        <Metric label="Omzet Tercatat" value={formatRupiah(revenue)} />
      </div>

      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="text-title-md font-semibold">Akun Pemilik Merchant</h2><p className="mt-1 text-body-sm text-on-surface-variant">Kontak utama untuk akun, billing, dan dukungan.</p></div>
          <span className={`rounded-full px-3 py-1 text-label-sm font-semibold ${owner ? "bg-tertiary-container/20 text-tertiary" : "bg-error/10 text-error"}`}>{owner ? "Owner aktif" : "Owner belum tersedia"}</span>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <ContactItem icon="person" label="Nama" value={owner?.display_name || "Belum diisi"} />
          <ContactItem icon="mail" label="Email / Gmail" value={owner?.email || "Belum tersedia"} href={owner?.email ? `mailto:${owner.email}` : undefined} />
          <ContactItem icon="call" label="Nomor Telepon" value={owner?.phone || "Belum diisi"} href={owner?.phone ? `tel:${owner.phone}` : undefined} />
        </div>
      </section>

      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <h2 className="text-title-md font-semibold">Kontrol Langganan</h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">Perubahan manual dicatat sebagai audit event.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <form action={changeMerchantPlanAction} className="flex flex-wrap gap-2">
            <input type="hidden" name="tenant_id" value={tenant.id} />
            <select name="plan_code" defaultValue={subscription?.plan_code ?? "starter"} className="rounded-xl border border-outline-variant px-3 py-2">
              {Object.values(PLANS).map((plan) => <option key={plan.id} value={plan.id}>{plan.name} — {formatRupiah(plan.priceIdr)}</option>)}
            </select>
            <button className="rounded-xl bg-primary px-4 py-2 font-semibold text-on-primary">Ubah Paket</button>
          </form>
          {["pending_payment", "active", "past_due", "cancelled"].map((status) => <form action={updateMerchantSubscriptionAction} key={status}><input type="hidden" name="tenant_id" value={tenant.id} /><input type="hidden" name="status" value={status} /><button className="rounded-xl border border-outline-variant px-4 py-2 text-body-md capitalize">{status.replace("_", " ")}</button></form>)}
          <form action={extendMerchantSubscriptionAction} className="flex gap-2">
            <input type="hidden" name="tenant_id" value={tenant.id} />
            <select name="days" className="rounded-xl border border-outline-variant px-3 py-2"><option value="30">+30 hari</option><option value="90">+90 hari</option><option value="365">+1 tahun</option></select>
            <button className="rounded-xl border border-primary px-4 py-2 font-semibold text-primary">Perpanjang</button>
          </form>
        </div>
      </section>

      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <h2 className="text-title-md font-semibold">Anggota Tim ({members.length})</h2>
        <div className="mt-4 divide-y divide-outline-variant/20">
          {members.map((member: { id: string; user_id: string; display_name: string; email: string; phone: string; role: string; status: string }) => (
            <div key={member.id} className="flex flex-col justify-between gap-2 py-3 text-body-md sm:flex-row sm:items-center">
              <div><p className="font-semibold text-on-surface">{member.display_name || member.email || member.user_id.slice(0, 8)}</p><p className="text-body-sm text-on-surface-variant">{member.email || "Email belum tersimpan"}{member.phone ? ` · ${member.phone}` : ""}</p></div>
              <span className="capitalize">{member.role} · {member.status}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <div><h2 className="text-title-md font-semibold">Pelanggan Tenant</h2><p className="mt-1 text-body-sm text-on-surface-variant">{orders.length} pesanan · {products.length} produk</p></div>
          <Link href={`/customers?tenant=${tenant.id}`} className="text-body-md font-semibold text-primary hover:underline">Lihat semua →</Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-body-md">
            <thead><tr className="border-b border-outline-variant/20 text-label-sm text-on-surface-variant"><th className="py-3">Pelanggan</th><th>Telepon</th><th>Pesanan</th><th>Total Belanja</th><th>Terdaftar</th><th /></tr></thead>
            <tbody>{customers.slice(0, 10).map((customer: { id: string; name: string; email: string; phone: string; created_at: string }) => {
              const stats = orderStats.get(customer.email.toLowerCase()) ?? { count: 0, total: 0 };
              return <tr key={customer.id} className="border-b border-outline-variant/10"><td className="py-3"><p className="font-semibold">{customer.name || "Tanpa nama"}</p><p className="text-body-sm text-on-surface-variant">{customer.email}</p></td><td>{customer.phone || "—"}</td><td>{stats.count}</td><td>{formatRupiah(stats.total)}</td><td>{new Date(customer.created_at).toLocaleDateString("id-ID")}</td><td className="text-right"><Link href={`/merchants/${tenant.id}/customers/${customer.id}`} className="font-semibold text-primary hover:underline">Detail</Link></td></tr>;
            })}</tbody>
          </table>
          {customers.length === 0 && <p className="py-8 text-center text-on-surface-variant">Belum ada pelanggan terdaftar.</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <h2 className="text-title-md font-semibold">Transaksi Billing</h2>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-body-md"><thead><tr><th className="py-2">Order ID</th><th>Status</th><th>Paket</th><th>Nominal</th><th>Tanggal</th></tr></thead><tbody>{transactions.map((tx: { id: string; external_order_id: string; status: string; target_plan_code: string; amount_idr: number; created_at: string }) => <tr key={tx.id} className="border-t border-outline-variant/20"><td className="py-3 font-mono">{tx.external_order_id}</td><td>{tx.status}</td><td>{getPlanById(tx.target_plan_code).name}</td><td>{formatRupiah(tx.amount_idr)}</td><td>{new Date(tx.created_at).toLocaleString("id-ID")}</td></tr>)}</tbody></table>{transactions.length === 0 && <p className="py-6 text-on-surface-variant">Belum ada transaksi billing.</p>}</div>
      </section>

      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <h2 className="text-title-md font-semibold">Invoice</h2>
        <div className="mt-4 space-y-2">{invoices.map((invoice: { id: string; invoice_number: string; amount_idr: number; status: string; created_at: string }) => <div key={invoice.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-surface-container-low p-3 text-body-md"><span className="font-mono">{invoice.invoice_number}</span><span>{formatRupiah(invoice.amount_idr)} · {invoice.status} · {new Date(invoice.created_at).toLocaleDateString("id-ID")}</span></div>)}{invoices.length === 0 && <p className="text-on-surface-variant">Belum ada invoice.</p>}</div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card"><p className="text-label-md text-on-surface-variant">{label}</p><p className="mt-1 text-title-lg font-bold">{value}</p></div>;
}

function ContactItem({ icon, label, value, href }: { icon: string; label: string; value: string; href?: string }) {
  const content = <><span className="material-symbols-outlined text-[22px] text-primary">{icon}</span><div className="min-w-0"><p className="text-label-sm text-on-surface-variant">{label}</p><p className="truncate text-body-md font-semibold text-on-surface">{value}</p></div></>;
  return href ? <a href={href} className="flex items-center gap-3 rounded-xl bg-surface-container-low p-4 hover:bg-surface-container">{content}</a> : <div className="flex items-center gap-3 rounded-xl bg-surface-container-low p-4">{content}</div>;
}
