import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { getCurrentTenantContext } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";
import { updateProfileAction, changePasswordAction } from "./actions";
import { SaveToast } from "@/components/save-toast";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function getProfileData(userId: string, tenantId: string) {
  const [userRes, membershipRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/platform_user?id=eq.${encodeURIComponent(userId)}&select=id,email&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/user_membership?user_id=eq.${encodeURIComponent(userId)}&tenant_id=eq.${encodeURIComponent(tenantId)}&select=display_name,phone&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const user = userRes.ok ? (await userRes.json())[0] : null;
  const membership = membershipRes.ok ? (await membershipRes.json())[0] : null;
  return {
    email: user?.email ?? "",
    displayName: membership?.display_name ?? "",
    phone: membership?.phone ?? "",
  };
}

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant) redirect("/");

  const profile = await getProfileData(user.id, ctx.tenant.id);

  return (
    <div className="flex flex-col gap-6">
      <SaveToast />
      <div>
        <h1 className="text-headline-md text-on-surface">Profil Akun</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Kelola informasi akun Anda.</p>
      </div>

      {/* Profile Info */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">person</span>
          Informasi Profil
        </h2>
        <form action={updateProfileAction} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Nama</label>
            <input name="display_name" defaultValue={profile.displayName} required placeholder="Nama lengkap" className="w-full rounded-xl border border-outline-variant px-4 py-3 text-body-md" />
          </div>
          <div className="space-y-2">
            <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Nomor Telepon</label>
            <input name="phone" defaultValue={profile.phone} placeholder="08xxxxxxxxxx" inputMode="tel" className="w-full rounded-xl border border-outline-variant px-4 py-3 text-body-md" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Email</label>
            <input name="email" defaultValue={profile.email} required type="email" placeholder="email@contoh.com" className="w-full rounded-xl border border-outline-variant px-4 py-3 text-body-md" />
          </div>
          <div className="md:col-span-2">
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              Simpan Profil
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">lock</span>
          Ubah Password
        </h2>
        <form action={changePasswordAction} className="grid grid-cols-1 gap-4 max-w-md">
          <div className="space-y-2">
            <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Password Lama</label>
            <input name="current_password" type="password" required className="w-full rounded-xl border border-outline-variant px-4 py-3 text-body-md" />
          </div>
          <div className="space-y-2">
            <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Password Baru</label>
            <input name="new_password" type="password" required minLength={6} className="w-full rounded-xl border border-outline-variant px-4 py-3 text-body-md" />
          </div>
          <div className="space-y-2">
            <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Konfirmasi Password Baru</label>
            <input name="confirm_password" type="password" required minLength={6} className="w-full rounded-xl border border-outline-variant px-4 py-3 text-body-md" />
          </div>
          <div>
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              Ubah Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
