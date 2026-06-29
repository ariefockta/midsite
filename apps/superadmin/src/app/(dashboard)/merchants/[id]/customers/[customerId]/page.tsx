import Link from "next/link";
import { notFound } from "next/navigation";
import { formatRupiah } from "@/lib/utils";
import { serviceHeaders } from "@/lib/postgrest";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string; customerId: string }> }) {
  const { id, customerId } = await params;
  const [tenantRes, customerRes, ordersRes, addressesRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/tenant?id=eq.${id}&select=id,name,subdomain&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/customer?id=eq.${customerId}&tenant_id=eq.${id}&select=id,name,email,phone,created_at&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/order?tenant_id=eq.${id}&select=id,customer_email,status,total_idr,created_at&order=created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/address?tenant_id=eq.${id}&customer_id=eq.${customerId}&select=*&order=is_primary.desc,created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const tenant = tenantRes.ok ? (await tenantRes.json())[0] : null;
  const customer = customerRes.ok ? (await customerRes.json())[0] : null;
  if (!tenant || !customer) notFound();
  const allOrders = ordersRes.ok ? await ordersRes.json() as Array<{ id: string; customer_email: string; status: string; total_idr: number; created_at: string }> : [];
  const orders = allOrders.filter((order) => order.customer_email.toLowerCase() === customer.email.toLowerCase());
  const addresses = addressesRes.ok ? await addressesRes.json() as Array<{ id: string; label: string; recipient: string; phone: string; address_line: string; city: string; postal_code: string; is_primary: boolean }> : [];
  const total = orders.filter((order) => !["cancelled", "refunded"].includes(order.status)).reduce((sum, order) => sum + Number(order.total_idr ?? 0), 0);

  return (
    <div className="space-y-6">
      <div><Link href={`/merchants/${id}`} className="text-body-md font-semibold text-primary hover:underline">← {tenant.name}</Link><h1 className="mt-2 text-headline-md font-bold">{customer.name || "Detail Pelanggan"}</h1><p className="text-body-md text-on-surface-variant">{customer.email} · {customer.phone || "Telepon belum diisi"}</p></div>
      <div className="grid gap-4 sm:grid-cols-3"><Metric label="Total Pesanan" value={String(orders.length)} /><Metric label="Total Belanja" value={formatRupiah(total)} /><Metric label="Terdaftar" value={new Date(customer.created_at).toLocaleDateString("id-ID")} /></div>
      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card"><h2 className="text-title-md font-semibold">Alamat Tersimpan</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{addresses.map((address) => <article key={address.id} className="rounded-xl bg-surface-container-low p-4"><div className="flex justify-between"><strong>{address.label || "Alamat"}</strong>{address.is_primary && <span className="text-label-sm font-semibold text-primary">Utama</span>}</div><p className="mt-2 text-body-md">{address.recipient} · {address.phone}</p><p className="mt-1 text-body-sm text-on-surface-variant">{[address.address_line, address.city, address.postal_code].filter(Boolean).join(", ")}</p></article>)}</div>{addresses.length === 0 && <p className="mt-4 text-on-surface-variant">Belum ada alamat tersimpan.</p>}</section>
      <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card"><h2 className="text-title-md font-semibold">Riwayat Pesanan</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-body-md"><thead><tr className="text-label-sm text-on-surface-variant"><th className="py-3">Order</th><th>Status</th><th>Total</th><th>Tanggal</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id} className="border-t border-outline-variant/20"><td className="py-3 font-mono">#{order.id.slice(0, 8)}</td><td className="capitalize">{order.status.replaceAll("_", " ")}</td><td>{formatRupiah(order.total_idr)}</td><td>{new Date(order.created_at).toLocaleString("id-ID")}</td></tr>)}</tbody></table></div>{orders.length === 0 && <p className="mt-4 text-on-surface-variant">Belum ada pesanan.</p>}</section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card"><p className="text-label-sm text-on-surface-variant">{label}</p><p className="mt-1 text-title-lg font-bold">{value}</p></div>;
}
