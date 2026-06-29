import { getCustomerSession } from "@/lib/customer-session";
import { updateCustomerProfile } from "../actions";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export default async function ProfilePage({ searchParams }: { searchParams?: Promise<{ complete?: string; next?: string }> }) {
  const session = await getCustomerSession();
  if (!session) return null;
  const params = await searchParams;
  const next = params?.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "";
  const res = await fetch(
    `${POSTGREST_URL}/customer?tenant_id=eq.${encodeURIComponent(session.tenantId)}&id=eq.${encodeURIComponent(session.id)}&select=email,name,phone&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const rows = res.ok ? await res.json() : [];
  const profile = rows[0] as { email?: string; name?: string; phone?: string | null } | undefined;

  return (
    <section className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-5 shadow-card md:p-7">
      <h1 className="text-headline-sm text-on-surface">Profil Saya</h1>
      <p className="mt-1 text-body-md text-on-surface-variant">Kelola data profil yang dipakai saat checkout.</p>
      {params?.complete === "phone" && (
        <div className="mt-5 rounded-2xl border border-tertiary/30 bg-tertiary-container/10 p-4 text-body-md text-on-surface">
          <p className="font-semibold">Lengkapi nomor telepon dulu.</p>
          <p className="mt-1 text-on-surface-variant">
            Nomor ini dipakai merchant untuk menghubungi Anda jika ada kendala pesanan atau pengiriman.
          </p>
        </div>
      )}
      <form action={updateCustomerProfile} className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        {next && <input type="hidden" name="next" value={next} />}
        <label className="space-y-2">
          <span className="text-body-md font-semibold text-on-surface">Nama</span>
          <input name="name" defaultValue={profile?.name ?? session.name} required className="w-full rounded-xl border border-outline-variant bg-white px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </label>
        <label className="space-y-2">
          <span className="text-body-md font-semibold text-on-surface">Telepon</span>
          <input name="phone" defaultValue={profile?.phone ?? ""} required placeholder="08xxxxxxxxxx" className="w-full rounded-xl border border-outline-variant bg-white px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </label>
        <label className="space-y-2 md:col-span-2">
          <span className="text-body-md font-semibold text-on-surface">Email</span>
          <input value={profile?.email ?? session.email} readOnly className="w-full rounded-xl border border-outline-variant bg-surface-container px-4 py-3 text-on-surface-variant" />
        </label>
        <div className="md:col-span-2">
          <button className="rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary hover:bg-primary/90">Simpan Profil</button>
        </div>
      </form>
    </section>
  );
}
