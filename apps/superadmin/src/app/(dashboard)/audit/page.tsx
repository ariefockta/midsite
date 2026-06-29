import { getSuperadminSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

const headers = {
  "Content-Type": "application/json",
  ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
};

async function getAuditLogs() {
  const res = await fetch(
    `${POSTGREST_URL}/audit_log?select=id,action,actor_kind,actor_id,tenant_id,resource_type,resource_id,before,after,created_at&order=created_at.desc&limit=100`,
    { headers, cache: "no-store" },
  );
  if (!res.ok) return [];
  return res.json() as Promise<Array<{
    id: string; action: string; actor_kind: string; actor_id: string | null; tenant_id: string | null;
    resource_type: string | null; resource_id: string | null; before: unknown; after: unknown; created_at: string;
  }>>;
}

export default async function AuditPage() {
  const session = await getSuperadminSession();
  if (!session) return null;

  let logs: Awaited<ReturnType<typeof getAuditLogs>> = [];
  try { logs = await getAuditLogs(); } catch { /* table may not exist */ }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Audit Log</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Riwayat aktivitas di seluruh platform.</p>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        {logs.length === 0 ? (
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-[48px] text-outline-variant/50">history</span>
            <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada data audit log.</p>
            <p className="text-body-md text-on-surface-variant mt-1">Data akan muncul saat ada aktivitas di platform.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-body-md">
              <thead>
                <tr className="border-b border-outline-variant/20 text-left text-label-sm font-label text-on-surface-variant uppercase tracking-wider">
                  <th className="pb-3 pr-4">Waktu</th>
                  <th className="pb-3 pr-4">Aksi</th>
                  <th className="pb-3 pr-4">Aktor</th>
                  <th className="pb-3 pr-4">Target</th>
                  <th className="pb-3">Detail</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-outline-variant/10">
                    <td className="py-3 pr-4 text-on-surface-variant whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="px-2 py-1 rounded-full bg-primary-container/10 text-primary text-label-sm font-label font-medium">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-on-surface">{log.actor_kind}{log.actor_id ? ` · ${log.actor_id.slice(0, 8)}` : ""}</td>
                    <td className="py-3 pr-4 text-on-surface-variant font-mono text-label-sm">{log.resource_type ?? "—"}{log.resource_id ? ` · ${log.resource_id.slice(0, 16)}` : ""}</td>
                    <td className="py-3 text-on-surface-variant text-label-sm">
                      {JSON.stringify(log.after ?? log.before ?? {}).slice(0, 80)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
