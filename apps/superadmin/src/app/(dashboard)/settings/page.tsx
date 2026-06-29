import { getSuperadminSession } from "@/lib/session";

export default async function SettingsPage() {
  const session = await getSuperadminSession();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Pengaturan</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Konfigurasi platform secara global.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-primary text-[24px]">settings</span>
            <h2 className="text-title-lg text-on-surface">Umum</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-body-md font-semibold text-on-surface">Nama Platform</label>
              <input
                defaultValue="Midsite"
                readOnly
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container text-body-md text-on-surface-variant"
              />
            </div>
            <div>
              <label className="text-body-md font-semibold text-on-surface">URL Website</label>
              <input
                defaultValue="https://midsite.id"
                readOnly
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container text-body-md text-on-surface-variant"
              />
            </div>
          </div>
        </div>

        {/* Admin Account */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-primary text-[24px]">admin_panel_settings</span>
            <h2 className="text-title-lg text-on-surface">Akun Admin</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-body-md font-semibold text-on-surface">Username</label>
              <input
                defaultValue={session.username}
                readOnly
                className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container text-body-md text-on-surface"
              />
            </div>
            <div>
              <label className="text-body-md font-semibold text-on-surface">Session Valid</label>
              <p className="mt-1 text-body-md text-tertiary font-medium">Active</p>
            </div>
          </div>
        </div>

        {/* System Info */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-primary text-[24px]">info</span>
            <h2 className="text-title-lg text-on-surface">Informasi Sistem</h2>
          </div>
          <div className="space-y-3 text-body-md">
            <div className="flex justify-between"><span className="text-on-surface-variant">App Version</span><span className="text-on-surface font-medium">1.0.0</span></div>
            <div className="flex justify-between"><span className="text-on-surface-variant">Next.js</span><span className="text-on-surface font-medium">15.5.18</span></div>
            <div className="flex justify-between"><span className="text-on-surface-variant">Database</span><span className="text-on-surface font-medium">PostgreSQL</span></div>
            <div className="flex justify-between"><span className="text-on-surface-variant">PostgREST</span><span className="text-on-surface font-medium">Connected</span></div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-surface-container-lowest rounded-2xl border border-error/20 p-6 shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-error text-[24px]">warning</span>
            <h2 className="text-title-lg text-on-surface">Danger Zone</h2>
          </div>
          <p className="text-body-md text-on-surface-variant mb-4">Tindakan berikut tidak dapat dibatalkan.</p>
          <div className="space-y-3">
            <button disabled className="w-full border border-error/30 text-error text-body-md font-semibold py-3 rounded-xl opacity-50 cursor-not-allowed">
              Hapus Semua Data (Coming Soon)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
