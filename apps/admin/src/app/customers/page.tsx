import { adminListTenants } from "@/lib/insforge";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

interface CustomerRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  created_at: string;
}

interface OrderRow {
  customer_email: string;
  total_idr: number;
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

async function listCustomers(tenantId: string): Promise<CustomerRow[]> {
  const res = await fetch(
    `${POSTGREST_URL}/customer?tenant_id=eq.${encodeURIComponent(tenantId)}&select=id,email,name,phone,created_at&order=created_at.desc`,
    { headers: headers(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return res.json();
}

async function listCustomerOrders(tenantId: string): Promise<OrderRow[]> {
  const res = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${encodeURIComponent(tenantId)}&select=customer_email,total_idr`,
    { headers: headers(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return res.json();
}

export default async function CustomersPage() {
  const tenant = (await adminListTenants())[0];

  if (!tenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Pelanggan</h1>
        <p className="mt-4 text-body-md text-on-surface-variant">Belum ada tenant.</p>
      </div>
    );
  }

  const [customers, orders] = await Promise.all([
    listCustomers(tenant.id),
    listCustomerOrders(tenant.id),
  ]);

  const orderStats = new Map<string, { count: number; total: number }>();
  for (const order of orders) {
    const key = order.customer_email.toLowerCase();
    const current = orderStats.get(key) ?? { count: 0, total: 0 };
    orderStats.set(key, { count: current.count + 1, total: current.total + (order.total_idr ?? 0) });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Pelanggan</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Customer yang mendaftar di storefront <strong>{tenant.name}</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card">
          <p className="text-label-sm font-label text-on-surface-variant">Total Pelanggan</p>
          <p className="mt-2 text-headline-md text-on-surface">{customers.length}</p>
        </div>
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card">
          <p className="text-label-sm font-label text-on-surface-variant">Pelanggan Dengan Pesanan</p>
          <p className="mt-2 text-headline-md text-on-surface">
            {customers.filter((customer) => orderStats.has(customer.email.toLowerCase())).length}
          </p>
        </div>
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card">
          <p className="text-label-sm font-label text-on-surface-variant">Total Pesanan Member</p>
          <p className="mt-2 text-headline-md text-on-surface">{orders.length}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface-container-lowest shadow-card">
        <table className="w-full text-body-md">
          <thead className="bg-surface-container-low text-left text-label-sm font-label text-on-surface-variant">
            <tr>
              <th className="p-4 font-medium">Nama</th>
              <th className="p-4 font-medium">Email</th>
              <th className="p-4 font-medium">Telepon</th>
              <th className="p-4 font-medium">Pesanan</th>
              <th className="p-4 font-medium">Tanggal Daftar</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-on-surface-variant">Belum ada pelanggan.</td>
              </tr>
            ) : (
              customers.map((customer) => {
                const stats = orderStats.get(customer.email.toLowerCase()) ?? { count: 0, total: 0 };
                return (
                  <tr key={customer.id} className="border-t border-outline-variant/20">
                    <td className="p-4 font-medium text-on-surface">{customer.name || "-"}</td>
                    <td className="p-4 text-on-surface-variant">{customer.email}</td>
                    <td className="p-4 text-on-surface-variant">{customer.phone || "-"}</td>
                    <td className="p-4 text-on-surface-variant">{stats.count}</td>
                    <td className="p-4 text-on-surface-variant">
                      {new Date(customer.created_at).toLocaleDateString("id-ID")}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
