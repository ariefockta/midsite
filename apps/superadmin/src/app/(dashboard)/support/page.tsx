import { getSuperadminSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

const headers = {
  "Content-Type": "application/json",
  ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
};

async function getTenants() {
  const res = await fetch(`${POSTGREST_URL}/tenant?select=id,name,subdomain,created_at&order=created_at.desc`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) return [];
  return res.json() as Promise<Array<{ id: string; name: string; subdomain: string; created_at: string }>>;
}

async function getConversationStats() {
  const res = await fetch(`${POSTGREST_URL}/support_conversation?select=status`, { headers, cache: "no-store" });
  if (!res.ok) return { open: 0, total: 0 };
  const rows = await res.json() as Array<{ status: string }>;
  return { open: rows.filter((row) => row.status === "open").length, total: rows.length };
}

export default async function SupportPage() {
  const session = await getSuperadminSession();
  if (!session) return null;

  const [tenants, conversations] = await Promise.all([getTenants(), getConversationStats()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Support</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Pantau dan kelola kebutuhan bantuan merchant.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[28px]">support</span>
            <div>
              <p className="text-headline-md font-bold text-on-surface">{tenants.length}</p>
              <p className="text-body-md text-on-surface-variant">Total Merchant</p>
            </div>
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-tertiary text-[28px]">chat</span>
            <div>
              <p className="text-headline-md font-bold text-on-surface">{conversations.open}</p>
              <p className="text-body-md text-on-surface-variant">Percakapan Terbuka</p>
            </div>
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-secondary text-[28px]">error_outline</span>
            <div>
              <p className="text-headline-md font-bold text-on-surface">{conversations.total}</p>
              <p className="text-body-md text-on-surface-variant">Total Percakapan</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4">Daftar Merchant</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-body-md">
            <thead>
              <tr className="border-b border-outline-variant/20 text-left text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                <th className="pb-3 pr-4">Nama</th>
                <th className="pb-3 pr-4">Subdomain</th>
                <th className="pb-3 pr-4">Bergabung</th>
                <th className="pb-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id} className="border-b border-outline-variant/10">
                  <td className="py-3 pr-4 font-medium text-on-surface">{t.name}</td>
                  <td className="py-3 pr-4 text-on-surface-variant">{t.subdomain}.midsite.id</td>
                  <td className="py-3 pr-4 text-on-surface-variant">
                    {new Date(t.created_at).toLocaleDateString("id-ID")}
                  </td>
                  <td className="py-3">
                    <a href={`/merchants/${t.id}`} className="text-primary hover:underline text-label-sm font-semibold">Kelola</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
