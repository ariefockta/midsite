import { serviceHeaders } from "@/lib/postgrest";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function probe(url: string) {
  const started = Date.now();
  try {
    const response = await fetch(url, { headers: serviceHeaders(), cache: "no-store" });
    return { ok: response.ok, latency: Date.now() - started };
  } catch {
    return { ok: false, latency: Date.now() - started };
  }
}

export default async function SystemPage() {
  const checks = await Promise.all([
    probe(`${POSTGREST_URL}/tenant?select=id&limit=1`).then((result) => ({ name: "PostgREST API", ...result })),
    probe(`${POSTGREST_URL}/subscription?select=id&limit=1`).then((result) => ({ name: "Subscription Service", ...result })),
    probe(`${POSTGREST_URL}/product?select=id&limit=1`).then((result) => ({ name: "Product Service", ...result })),
  ]);
  return (
    <div className="space-y-6">
      <div><h1 className="text-headline-md font-bold">Status Sistem</h1><p className="mt-1 text-body-md text-on-surface-variant">Pemeriksaan koneksi layanan inti secara langsung.</p></div>
      <div className="grid gap-4 md:grid-cols-3">
        {checks.map((check) => <article key={check.name} className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-card">
          <div className="flex items-center justify-between"><span className="font-semibold">{check.name}</span><span className={`h-3 w-3 rounded-full ${check.ok ? "bg-tertiary" : "bg-error"}`} /></div>
          <p className={`mt-3 text-title-lg font-bold ${check.ok ? "text-tertiary" : "text-error"}`}>{check.ok ? "Operational" : "Unavailable"}</p>
          <p className="mt-1 text-body-sm text-on-surface-variant">Latency {check.latency} ms</p>
        </article>)}
      </div>
    </div>
  );
}
