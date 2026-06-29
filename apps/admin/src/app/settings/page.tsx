// Settings page — wired to real tenant data from DB
import Link from "next/link";
import { getTenantQuota, hasFeature } from "@/lib/quota";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { ApiSection } from "./api-section";
import { CustomDomainSection } from "./custom-domain-section";
import { updateEmailPrefsAction } from "./email-actions";
import { getLocale } from "@/lib/locale";
import { updateShippingOriginAction } from "./shipping-actions";
import { updateManualPaymentAction } from "./payment-actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function serviceHeaders(): HeadersInit {
  return INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {};
}

const INTEGRATIONS = [
  { icon: "payment", title: "Payment Gateway", desc: "Midtrans (Snap + multi-channel)", configured: Boolean(process.env.MIDTRANS_SERVER_KEY) },
  { icon: "local_shipping", title: "Pengiriman", desc: "JNE, J&T, SiCepat melalui Biteship", configured: Boolean(process.env.BITESHIP_API_KEY) },
  { icon: "mail", title: "Pengiriman Email", desc: "Email transaksi melalui SMTP", configured: Boolean(process.env.SMTP_HOST && process.env.SMTP_PASS) },
];

async function getSettingsData(tenantId: string) {
  const [domainRes, themeRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/custom_domain?tenant_id=eq.${tenantId}&select=id,host,status,verification_token&order=created_at.desc`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/theme_settings?tenant_id=eq.${tenantId}&select=content_json&limit=1`, { cache: "no-store" }),
  ]);
  const domains = domainRes.ok ? await domainRes.json() : [];
  const themeRows = themeRes.ok ? await themeRes.json() : [];
  const prefs = themeRows[0]?.content_json?.emailPrefs ?? {};
  const shippingOrigin = themeRows[0]?.content_json?.shippingOrigin ?? {};
  const manualPayment = themeRows[0]?.content_json?.manualPayment ?? {};
  return {
    domains,
    emailPrefs: {
      emailOrderPaid: prefs.emailOrderPaid !== false,
      emailShipped: prefs.emailShipped !== false,
      emailCancelled: prefs.emailCancelled !== false,
    },
    shippingOrigin: {
      senderName: shippingOrigin.senderName ?? "",
      phone: shippingOrigin.phone ?? "",
      addressLine: shippingOrigin.addressLine ?? "",
      province: shippingOrigin.province ?? "",
      city: shippingOrigin.city ?? "",
      district: shippingOrigin.district ?? "",
      village: shippingOrigin.village ?? "",
      postalCode: shippingOrigin.postalCode ?? "",
    },
    manualPayment: {
      bankName: manualPayment.bankName ?? "",
      accountNumber: manualPayment.accountNumber ?? "",
      accountHolder: manualPayment.accountHolder ?? "",
      qrisLabel: manualPayment.qrisLabel ?? "",
      instructions: manualPayment.instructions ?? "Silakan transfer sesuai nominal order. Pesanan diproses setelah admin toko memverifikasi pembayaran.",
      codEnabled: manualPayment.codEnabled !== false,
    },
  };
}

export default async function SettingsPage() {
  const ctx = await getCurrentTenantContext();
  if (!hasMinRole(ctx.role, "admin")) {
    redirect("/");
  }

  const tenant = ctx.tenant;
  const locale = await getLocale();
  const copy = locale === "en" ? {
    title: "Settings",
    subtitle: "Manage store configuration and platform services.",
    storeInfo: "Store Information",
    storeName: "Store Name",
    subdomain: "Subdomain",
    storefrontUrl: "Storefront URL",
    domain: "Domain",
    platformSubdomain: "Platform subdomain (active)",
    active: "Active",
    customDomainLocked: "Custom domains are available on the Pro plan.",
    upgrade: "Upgrade",
    emailNotifications: "Email Notifications",
    paidEmail: "Order Confirmation Email",
    paidEmailDesc: "Sent when an order is paid",
    shippedEmail: "Shipping Email",
    shippedEmailDesc: "Sent when an order is shipped",
    cancelledEmail: "Cancellation Email",
    cancelledEmailDesc: "Sent when an order is cancelled",
    saveNotifications: "Save Notifications",
    serviceStatus: "Service Status",
    configured: "Active",
    notConfigured: "Not configured",
    branding: "White-Label / Branding",
    hideBranding: "Hide Midsite branding on storefront",
    hideBrandingDesc: "Remove the \"Powered by Midsite\" text from your store footer",
    brandingLocked: "White-label is available on the Business plan.",
    upgradeBusiness: "Upgrade to Business",
  } : {
    title: "Pengaturan",
    subtitle: "Kelola konfigurasi toko dan layanan platform.",
    storeInfo: "Informasi Toko",
    storeName: "Nama Toko",
    subdomain: "Subdomain",
    storefrontUrl: "Storefront URL",
    domain: "Domain",
    platformSubdomain: "Subdomain platform (aktif)",
    active: "Aktif",
    customDomainLocked: "Custom domain tersedia mulai paket Pro.",
    upgrade: "Upgrade",
    emailNotifications: "Email Notifikasi",
    paidEmail: "Email Konfirmasi Pesanan",
    paidEmailDesc: "Dikirim saat pesanan dibayar",
    shippedEmail: "Email Pengiriman",
    shippedEmailDesc: "Dikirim saat pesanan dikirim",
    cancelledEmail: "Email Pembatalan",
    cancelledEmailDesc: "Dikirim saat pesanan dibatalkan",
    saveNotifications: "Simpan Notifikasi",
    serviceStatus: "Status Layanan",
    configured: "Aktif",
    notConfigured: "Belum dikonfigurasi",
    branding: "White-Label / Branding",
    hideBranding: "Sembunyikan branding Midsite di storefront",
    hideBrandingDesc: "Hapus teks \"Ditenagai oleh Midsite\" dari footer toko Anda",
    brandingLocked: "White-label tersedia pada paket Business.",
    upgradeBusiness: "Upgrade ke Business",
  };

  const quota = tenant ? await getTenantQuota(tenant.id) : null;
  const canCustomDomain = quota ? hasFeature(quota.planId, "customDomain") : false;
  const canEmailNotification = quota ? hasFeature(quota.planId, "emailNotification") : false;
  const canWhiteLabel = quota ? hasFeature(quota.planId, "whiteLabel") : false;
  const settingsData = tenant
    ? await getSettingsData(tenant.id)
    : {
        domains: [],
        emailPrefs: { emailOrderPaid: true, emailShipped: true, emailCancelled: true },
        shippingOrigin: {
          senderName: "",
          phone: "",
          addressLine: "",
          province: "",
          city: "",
          district: "",
          village: "",
          postalCode: "",
        },
        manualPayment: {
          bankName: "",
          accountNumber: "",
          accountHolder: "",
          qrisLabel: "",
          instructions: "Silakan transfer sesuai nominal order. Pesanan diproses setelah admin toko memverifikasi pembayaran.",
          codEnabled: true,
        },
      };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">{copy.title}</h1>
        <p className="text-body-md text-on-surface-variant mt-1">{copy.subtitle}</p>
      </div>

      {/* Store Info — from real DB */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">storefront</span>
          {copy.storeInfo}
        </h2>
        {tenant ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{copy.storeName}</label>
              <p className="text-body-lg text-on-surface font-medium mt-1">{tenant.name}</p>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{copy.subdomain}</label>
              <p className="text-body-lg text-on-surface font-medium mt-1">{tenant.subdomain}.midsite.id</p>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{copy.storefrontUrl}</label>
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

      {/* Shipping origin */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">warehouse</span>
          Alamat Asal Pengiriman
        </h2>
        <p className="mb-5 text-body-sm text-on-surface-variant">
          Dipakai untuk menghitung ongkir dan pickup kurir. Lengkapi sebelum mengaktifkan Biteship.
        </p>
        <form action={updateShippingOriginAction} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <input name="sender_name" defaultValue={settingsData.shippingOrigin.senderName} required placeholder="Nama pengirim / gudang" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="phone" defaultValue={settingsData.shippingOrigin.phone} required placeholder="Nomor telepon pickup" className="rounded-xl border border-outline-variant px-4 py-3" />
          <textarea name="address_line" defaultValue={settingsData.shippingOrigin.addressLine} required rows={3} placeholder="Alamat lengkap pickup" className="rounded-xl border border-outline-variant px-4 py-3 md:col-span-2" />
          <input name="province" defaultValue={settingsData.shippingOrigin.province} required placeholder="Provinsi" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="city" defaultValue={settingsData.shippingOrigin.city} required placeholder="Kota / Kabupaten" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="district" defaultValue={settingsData.shippingOrigin.district} required placeholder="Kecamatan" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="village" defaultValue={settingsData.shippingOrigin.village} required placeholder="Kelurahan / Desa" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="postal_code" defaultValue={settingsData.shippingOrigin.postalCode} required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} placeholder="Kode pos 5 digit" className="rounded-xl border border-outline-variant px-4 py-3" />
          <div className="md:col-span-2">
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              Simpan Alamat Asal
            </button>
          </div>
        </form>
      </div>

      {/* Manual payment */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">payments</span>
          Pembayaran Customer Tenant
        </h2>
        <p className="mb-5 text-body-sm text-on-surface-variant">
          Untuk go-live v1, pembayaran customer toko menggunakan transfer/QRIS/COD tenant. Midtrans hanya dipakai untuk billing paket tenant ke Midsite.
        </p>
        <form action={updateManualPaymentAction} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <input name="bank_name" defaultValue={settingsData.manualPayment.bankName} placeholder="Nama bank, contoh: BCA" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="account_number" defaultValue={settingsData.manualPayment.accountNumber} placeholder="Nomor rekening" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="account_holder" defaultValue={settingsData.manualPayment.accountHolder} placeholder="Nama pemilik rekening" className="rounded-xl border border-outline-variant px-4 py-3" />
          <input name="qris_label" defaultValue={settingsData.manualPayment.qrisLabel} placeholder="Label QRIS / instruksi scan QRIS" className="rounded-xl border border-outline-variant px-4 py-3" />
          <textarea name="instructions" defaultValue={settingsData.manualPayment.instructions} rows={4} placeholder="Instruksi pembayaran untuk customer" className="rounded-xl border border-outline-variant px-4 py-3 md:col-span-2" />
          <label className="flex items-center gap-3 rounded-xl border border-outline-variant/30 bg-surface-container-low px-4 py-3 md:col-span-2">
            <input name="cod_enabled" type="checkbox" defaultChecked={settingsData.manualPayment.codEnabled} className="h-4 w-4 text-primary" />
            <span className="text-body-md text-on-surface">Aktifkan opsi COD / bayar di tempat</span>
          </label>
          <div className="md:col-span-2">
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              Simpan Pembayaran Customer
            </button>
          </div>
        </form>
      </div>

      {/* Domain */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">language</span>
          {copy.domain}
        </h2>
        <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <div>
            <p className="text-body-md font-semibold text-on-surface">{tenant?.subdomain ?? "—"}.midsite.id</p>
            <p className="text-label-sm font-label text-on-surface-variant">{copy.platformSubdomain}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-tertiary-container/20 text-tertiary text-label-sm font-label font-medium">{copy.active}</span>
        </div>
        {canCustomDomain ? (
          <CustomDomainSection domains={settingsData.domains} maxDomains={quota?.plan.maxDomains ?? 0} locale={locale} />
        ) : (
          <div className="mt-4 p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
              <p className="text-body-sm text-on-surface-variant">{copy.customDomainLocked}</p>
            </div>
            <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
              {copy.upgrade}
            </Link>
          </div>
        )}
      </div>

      {/* Email Notifikasi */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">mail</span>
          {copy.emailNotifications}
        </h2>
        {canEmailNotification ? (
          <form action={updateEmailPrefsAction} className="space-y-3">
            <input type="hidden" name="tenant_id" value={tenant?.id ?? ""} />
            <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-tertiary text-[20px]">check_circle</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">{copy.paidEmail}</p>
                  <p className="text-label-sm font-label text-on-surface-variant">{copy.paidEmailDesc}</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input name="email_order_paid" type="checkbox" defaultChecked={settingsData.emailPrefs.emailOrderPaid} className="sr-only peer" />
                <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-tertiary text-[20px]">local_shipping</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">{copy.shippedEmail}</p>
                  <p className="text-label-sm font-label text-on-surface-variant">{copy.shippedEmailDesc}</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input name="email_shipped" type="checkbox" defaultChecked={settingsData.emailPrefs.emailShipped} className="sr-only peer" />
                <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-error text-[20px]">cancel</span>
                <div>
                  <p className="text-body-md font-semibold text-on-surface">{copy.cancelledEmail}</p>
                  <p className="text-label-sm font-label text-on-surface-variant">{copy.cancelledEmailDesc}</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input name="email_cancelled" type="checkbox" defaultChecked={settingsData.emailPrefs.emailCancelled} className="sr-only peer" />
                <div className="w-11 h-6 bg-outline-variant/40 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              {copy.saveNotifications}
            </button>
          </form>
        ) : (
          <div className="p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
              <p className="text-body-sm text-on-surface-variant">Email notifikasi tersedia mulai paket Pro.</p>
            </div>
            <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
              Upgrade
            </Link>
          </div>
        )}
      </div>

      {/* Platform service status */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">extension</span>
          {copy.serviceStatus}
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
                item.configured ? "bg-tertiary-container/20 text-tertiary" : "bg-secondary-container/20 text-secondary"
              }`}>
                {item.configured ? copy.configured : copy.notConfigured}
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
          {copy.branding}
        </h2>
        {canWhiteLabel ? (
          <div className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-[20px]">visibility_off</span>
              <div>
                <p className="text-body-md font-semibold text-on-surface">{copy.hideBranding}</p>
                <p className="text-label-sm font-label text-on-surface-variant">{copy.hideBrandingDesc}</p>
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
              <p className="text-body-sm text-on-surface-variant">{copy.brandingLocked}</p>
            </div>
            <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
              {copy.upgradeBusiness}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
