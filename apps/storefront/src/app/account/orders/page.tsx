import Link from "next/link";
import { getCustomerSession } from "@/lib/customer-session";
import { formatRupiah } from "@/lib/utils";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export default async function OrdersPage() {
  const session = await getCustomerSession();
  if (!session) return null;
  const res = await fetch(`${POSTGREST_URL}/order?tenant_id=eq.${session.tenantId}&customer_email=eq.${encodeURIComponent(session.email)}&select=id,status,total_idr,created_at&order=created_at.desc&limit=30`, { headers: serviceHeaders(), cache: "no-store" });
  const orders = res.ok ? await res.json() as Array<{ id: string; status: string; total_idr: number; created_at: string }> : [];
  return (
    <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card md:p-7">
      <h1 className="text-headline-sm text-on-surface">Pesanan Saya</h1>
      <p className="mt-1 text-body-md text-on-surface-variant">Pantau status dan detail seluruh pesanan.</p>
      <div className="mt-6 space-y-3">
        {orders.length === 0 ? <p className="rounded-xl bg-surface-container-low p-6 text-center text-on-surface-variant">Belum ada pesanan.</p> : orders.map((o) => (
          <Link key={o.id} href={`/order/${o.id}` as never} className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/30 p-4 hover:border-primary/40 sm:flex-row sm:items-center">
            <div><p className="font-mono font-semibold">#{o.id.slice(0, 8)}</p><p className="text-body-sm text-on-surface-variant">{new Date(o.created_at).toLocaleDateString("id-ID")}</p></div>
            <div className="flex items-center justify-between gap-4 sm:justify-end"><span className="rounded-full bg-primary/10 px-3 py-1 text-label-sm font-semibold capitalize text-primary">{o.status.replaceAll("_", " ")}</span><strong>{formatRupiah(o.total_idr)}</strong></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
