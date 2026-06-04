// Customer account & order history — wired to real order data
import Link from "next/link";
import { getTenantFromHeaders } from "@/lib/tenant";
import { fetchTenantBySubdomain } from "@/lib/insforge";
import { StorefrontHeader } from "@/components/storefront-header";
import { StorefrontFooter } from "@/components/storefront-footer";
import { formatRupiah } from "@/lib/utils";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function getCustomerOrders(tenantId: string) {
  // For MVP, fetch all orders for tenant (customer auth filter will be added later)
  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,status,total_idr,customer_email,customer_name,created_at&order=created_at.desc&limit=20`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  return res.json();
}

const STATUS_LABEL: Record<string, { text: string; style: string }> = {
  pending_payment: { text: "Menunggu Bayar", style: "bg-secondary-container/20 text-secondary" },
  paid: { text: "Dibayar", style: "bg-tertiary-container/20 text-tertiary" },
  packed: { text: "Dikemas", style: "bg-primary-container/20 text-primary" },
  shipped: { text: "Dikirim", style: "bg-inverse-primary/20 text-primary" },
  delivered: { text: "Diterima", style: "bg-tertiary-container/30 text-tertiary" },
  cancelled: { text: "Dibatalkan", style: "bg-surface-container-high text-on-surface-variant" },
  refunded: { text: "Dikembalikan", style: "bg-error-container/20 text-error" },
};

export default async function AccountPage() {
  const { tenantId, subdomain } = await getTenantFromHeaders();
  if (!tenantId || !subdomain) return null;
  const tenant = await fetchTenantBySubdomain(subdomain);
  if (!tenant) return null;

  const orders = await getCustomerOrders(tenant.id);

  return (
    <>
      <StorefrontHeader tenantId={tenant.id} tenantName={tenant.name} />
      <main className="flex-grow bg-surface">
        <div className="max-w-container mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          <nav className="flex items-center gap-2 text-on-surface-variant font-label text-label-sm mb-6">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-medium">Akun Saya</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-full bg-primary-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-on-primary text-[28px]">person</span>
                  </div>
                  <div>
                    <p className="text-body-lg font-semibold text-on-surface">Customer</p>
                    <p className="text-body-md text-on-surface-variant">Akun toko {tenant.name}</p>
                  </div>
                </div>
                <nav className="space-y-1">
                  <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary font-semibold bg-primary-container/10">
                    <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                    <span className="text-body-md">Pesanan Saya</span>
                  </a>
                  <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors">
                    <span className="material-symbols-outlined text-[20px]">location_on</span>
                    <span className="text-body-md">Alamat</span>
                  </a>
                </nav>
              </div>
            </div>

            {/* Order history — real data */}
            <div className="lg:col-span-3">
              <h1 className="text-headline-md text-on-surface mb-6">Pesanan Saya</h1>
              {orders.length === 0 ? (
                <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-12 text-center shadow-card">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant/50">shopping_bag</span>
                  <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada pesanan.</p>
                  <Link href="/" className="mt-4 inline-flex items-center gap-2 text-primary font-semibold text-body-md hover:underline">
                    Mulai belanja <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((o: { id: string; status: string; total_idr: number; customer_name: string; created_at: string }) => {
                    const s = STATUS_LABEL[o.status] ?? { text: o.status, style: "bg-surface-container-high text-on-surface-variant" };
                    return (
                      <div key={o.id} className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card hover:shadow-card-hover transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center">
                              <span className="material-symbols-outlined text-primary text-[24px]">package_2</span>
                            </div>
                            <div>
                              <p className="text-body-md font-semibold text-on-surface font-mono">#{o.id.slice(0, 8)}</p>
                              <p className="text-label-sm font-label text-on-surface-variant">
                                {new Date(o.created_at).toLocaleDateString("id-ID")}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={`px-3 py-1 rounded-full text-label-sm font-label font-medium ${s.style}`}>
                              {s.text}
                            </span>
                            <span className="text-body-lg font-semibold text-on-surface">{formatRupiah(o.total_idr)}</span>
                            <Link href={`/order/${o.id}` as never} className="text-primary hover:underline text-body-md font-semibold flex items-center gap-1">
                              Detail <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <StorefrontFooter tenantName={tenant.name} />
    </>
  );
}
