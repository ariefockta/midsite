import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { serviceHeaders } from "@/lib/postgrest";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ tenant?: string; q?: string }> }) {
  const { tenant = "", q = "" } = await searchParams;
  const [customersRes, tenantsRes, ordersRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/customer?select=id,tenant_id,name,email,phone,created_at&order=created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/tenant?select=id,name,subdomain&order=name.asc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/order?select=tenant_id,customer_email,total_idr,status`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const customers = customersRes.ok ? await customersRes.json() as Array<{ id: string; tenant_id: string; name: string; email: string; phone: string; created_at: string }> : [];
  const tenants = tenantsRes.ok ? await tenantsRes.json() as Array<{ id: string; name: string; subdomain: string }> : [];
  const orders = ordersRes.ok ? await ordersRes.json() as Array<{ tenant_id: string; customer_email: string; total_idr: number; status: string }> : [];
  const tenantMap = new Map(tenants.map((item) => [item.id, item]));
  const stats = new Map<string, { count: number; total: number }>();
  for (const order of orders) {
    const key = `${order.tenant_id}:${order.customer_email.toLowerCase()}`;
    const current = stats.get(key) ?? { count: 0, total: 0 };
    stats.set(key, { count: current.count + 1, total: current.total + (!["cancelled", "refunded"].includes(order.status) ? Number(order.total_idr ?? 0) : 0) });
  }
  const query = q.trim().toLowerCase();
  const filtered = customers.filter((customer) => (!tenant || customer.tenant_id === tenant) && (!query || customer.name.toLowerCase().includes(query) || customer.email.toLowerCase().includes(query) || customer.phone.includes(query)));

  return (
    <div className="space-y-6">
      <div><h1 className="text-headline-md font-bold">Pelanggan Platform</h1><p className="mt-1 text-body-md text-on-surface-variant">{filtered.length} pelanggan dari seluruh tenant.</p></div>
      <form className="grid gap-3 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-card md:grid-cols-[1fr_240px_auto]">
        <input name="q" defaultValue={q} placeholder="Cari nama, email, atau telepon..." className="rounded-xl border border-outline-variant/40 px-4 py-3 outline-none focus:border-primary" />
        <select name="tenant" defaultValue={tenant} className="rounded-xl border border-outline-variant/40 px-4 py-3"><option value="">Semua tenant</option>{tenants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <button className="rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary">Filter</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-outline-variant/20 bg-surface-container-lowest shadow-card">
        <table className="w-full min-w-[900px] text-left text-body-md">
          <thead><tr className="bg-surface-container-low text-label-sm text-on-surface-variant"><th className="p-4">Pelanggan</th><th className="p-4">Tenant</th><th className="p-4">Telepon</th><th className="p-4">Pesanan</th><th className="p-4">Total Belanja</th><th className="p-4">Terdaftar</th><th className="p-4" /></tr></thead>
          <tbody>{filtered.map((customer) => {
            const tenantInfo = tenantMap.get(customer.tenant_id);
            const customerStats = stats.get(`${customer.tenant_id}:${customer.email.toLowerCase()}`) ?? { count: 0, total: 0 };
            return <tr key={customer.id} className="border-t border-outline-variant/20"><td className="p-4"><p className="font-semibold">{customer.name || "Tanpa nama"}</p><p className="text-body-sm text-on-surface-variant">{customer.email}</p></td><td className="p-4"><Link href={`/merchants/${customer.tenant_id}`} className="font-semibold text-primary hover:underline">{tenantInfo?.name ?? customer.tenant_id.slice(0, 8)}</Link></td><td className="p-4">{customer.phone || "—"}</td><td className="p-4">{customerStats.count}</td><td className="p-4">{formatRupiah(customerStats.total)}</td><td className="p-4">{new Date(customer.created_at).toLocaleDateString("id-ID")}</td><td className="p-4 text-right"><Link href={`/merchants/${customer.tenant_id}/customers/${customer.id}`} className="font-semibold text-primary hover:underline">Detail</Link></td></tr>;
          })}</tbody>
        </table>
        {filtered.length === 0 && <p className="p-10 text-center text-on-surface-variant">Pelanggan tidak ditemukan.</p>}
      </div>
    </div>
  );
}
