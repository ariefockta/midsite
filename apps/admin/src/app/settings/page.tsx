// Settings page — wired to real tenant data from DB
import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { ApiSection } from "./api-section";

const INTEGRATIONS = [
  { icon: "payment", title: "Payment Gateway", desc: "Midtrans (Snap + multi-channel)", status: "configured", href: "/settings" },
  { icon: "local_shipping", title: "Pengiriman", desc: "JNE, J&T, SiCepat via Biteship", status: "configured", href: "/settings" },
  { icon: "code", title: "API Access", desc: "API key & webhook URL", status: "active", href: "/settings" },
];

export default async function SettingsPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];

  const quota = tenant ? await getTenantQuota(tenant.id) : null;
  const canCustomDomain = quota ? hasFeature(quota.planId, "customDomain") : false;
  const canEmailNotification = quota ? hasFeature(quota.planId, "emailNotification") : false;
  const canWhiteLabel = quota ? hasFeature(quota.planId, "whiteLabel") : false;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Pengaturan</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Kelola konfigurasi toko dan integrasi.</p>
      </div>

      {/* Store Info — from real DB */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">storefront</span>
          Informasi Toko
        </h2>
        {tenant ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Nama Toko</label>
              <p className="text-body-lg text-on-surface font-medium mt-1">{tenant.name}</p>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Subdomain</label>
              <p className="text-body-lg text-on-surface font-medium mt-1">{tenant.subdomain}.midsite.id</p>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Storefront URL</label>
              <a href={`http://${tenant.subdomain}.localhost:3000`} target="_blank" rel="noreferrer" className="text-body-md text-primary hover:underline flex items-center gap-1 mt-1">
                {tenant.subdomain}.localhost:3000
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
              </a>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Tenant ID</label>
              <p className="text-body-md text-on-surface-variant font-mono mt-1">{tenant.id.slice(0, 8)}...</p>
            </div>
          </div>
        ) : (
          <p className="text-body-md text-on-surface-variant">Belum ada tenant.</p>
        )}
      </div>

      {/* Domain */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">language</span>
          Domain
        </h2>
        <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <div>
            <p className="text-body-md font-semibold text-on-surface">{tenant?.subdomain ?? "—"}.midsite.id</p>
            <p className="text-label-sm font-label text-on-surface-variant">Subdomain platform (aktif)</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-tertiary-container/20 text-tertiary text-label-sm font-label font-medium">Active</span>
        </div>
        {canCustomDomain ? (
          <button className="mt-4 px-5 py-2.5 rounded-full border border-outline-variant text-body-md text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Tambah Custom Domain
          </button>
        ) : (
          <div className="mt-4 p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
              <p className="text-body-sm text-on-surface-variant">Custom domain tersedia mulai paket Basic.</p>
            </div>
            <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
              Upgrade
            </Link>
          </div>
        )}
      </div>

      {/* Email Notifikasi */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">mail</span>
          Email Notifikasi
        </h2>
        {canEmailNotification ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-tertiary text-[20px]">check_circle</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">Email Konfirmasi Pesanan</p>
                  <p className="text-label-sm font-label text-on-surface-variant">Dikirim saat pesanan dibayar</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-tertiary text-[20px]">local_shipping</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">Email Pengiriman</p>
                  <p className="text-label-sm font-label text-on-surface-variant">Dikirim saat pesanan dikirim</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-error text-[20px]">cancel</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">Email Pembatalan</p>
                  <p className="text-label-sm font-label text-on-surface-variant">Dikirim saat pesanan dibatalkan</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
              <p className="text-body-sm text-on-surface-variant">Email notifikasi tersedia mulai paket Basic.</p>
            </div>
            <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
              Upgrade
            </Link>
          </div>
        )}
      </div>

      {/* Integrations */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">extension</span>
          Integrasi
        </h2>
        <div className="space-y-3">
          {INTEGRATIONS.map((item) => (
            <div key={item.title} className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 hover:bg-surface-container-low transition-colors">
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-primary text-[24px]">{item.icon}</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">{item.title}</p>
                  <p className="text-label-sm font-label text-on-surface-variant">{item.desc}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-label-sm font-label font-medium ${
                item.status === "active" ? "bg-tertiary-container/20 text-tertiary" : "bg-surface-container-high text-on-surface-variant"
              }`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* API Access */}
      {quota && tenant && (
        <ApiSection planId={quota.planId} tenantId={tenant.id} />
      )}

      {/* White-Label / Branding */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">palette</span>
          White-Label / Branding
        </h2>
        {canWhiteLabel ? (
          <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-[20px]">visibility_off</span>
              <div>
                <p className="text-body-md font-semibold text-on-surface">Sembunyikan branding Midsite di storefront</p>
                <p className="text-label-sm font-label text-on-surface-variant">Hapus teks &quot;Ditenagai oleh Midsite&quot; dari footer toko Anda</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" />
              <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
              <p className="text-body-sm text-on-surface-variant">White-label tersedia pada paket Business. Hapus branding Midsite dari storefront.</p>
            </div>
            <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
              Upgrade ke Business
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
