// Merchant List — semua tenant terdaftar
import Link from "next/link";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

interface Merchant {
  id: string;
  name: string;
  subdomain: string;
  owner_email: string;
  created_at: string;
  plan_name: string | null;
  status: string;
}

async function fetchMerchants(): Promise<Merchant[]> {
  const [tenantsRes, subsRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/tenant?select=id,name,subdomain,created_at&order=created_at.desc`, { cache: "no-store" }),
    fetch(`${POSTGREST_URL}/subscription?select=tenant_id,status,plan:plan_id(name)`, { cache: "no-store" }),
  ]);

  const tenants = tenantsRes.ok ? await tenantsRes.json() : [];
  const subs = subsRes.ok ? await subsRes.json() : [];

  const subMap = new Map<string, { plan: string; status: string }>();
  for (const s of subs) {
    subMap.set(s.tenant_id, { plan: s.plan?.name ?? "Free", status: s.status });
  }

  return tenants.map((t: Record<string, string>) => ({
    id: t.id,
    name: t.name,
    subdomain: t.subdomain,
    owner_email: "-",
    created_at: t.created_at,
    plan_name: subMap.get(t.id)?.plan ?? null,
    status: subMap.get(t.id)?.status ?? "free",
  }));
}

export default async function MerchantsPage() {
  const merchants = await fetchMerchants();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-md text-on-surface font-bold">Merchant</h1>
        <p className="text-body-md text-on-surface-variant mt-1">{merchants.length} merchant terdaftar</p>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-outline-variant/30 bg-surface-container-low">
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">MERCHANT</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">SUBDOMAIN</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">PLAN</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">STATUS</th>
              <th className="text-left px-6 py-4 text-label-md font-semibold text-on-surface-variant">TERDAFTAR</th>
            </tr>
          </thead>
          <tbody>
            {merchants.map((m) => (
              <tr key={m.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/50 transition-colors">
                <td className="px-6 py-4">
                  <Link href={`/merchants/${m.id}`} className="hover:text-primary transition-colors">
                    <p className="text-body-md text-on-surface font-medium">{m.name}</p>
                    <p className="text-label-sm text-on-surface-variant">{m.owner_email}</p>
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <span className="text-body-md text-primary font-mono">{m.subdomain}</span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-label-sm font-semibold ${m.plan_name ? "bg-tertiary-container/20 text-tertiary" : "bg-surface-container text-on-surface-variant"}`}>
                    {m.plan_name ?? "Free"}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-label-sm font-semibold ${m.status === "active" ? "bg-tertiary-container/20 text-tertiary" : "bg-surface-container text-on-surface-variant"}`}>
                    {m.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-body-md text-on-surface-variant">
                  {new Date(m.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
