import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota } from "@/lib/quota";

const HELP_TOPICS = [
  {
    id: "memulai",
    icon: "rocket_launch",
    title: "Memulai",
    desc: "Setup toko pertama kali",
    steps: [
      "Lengkapi profil toko di Settings — nama toko, nomor WhatsApp, dan kontak.",
      "Tambahkan produk dari menu Produk. Isi judul, harga, gambar, dan kategori.",
      "Buka Storefront Editor untuk atur tampilan: hero, produk pilihan, warna brand.",
      "Klik Publish di editor saat tampilan sudah sesuai keinginan.",
    ],
  },
  {
    id: "produk",
    icon: "inventory_2",
    title: "Produk & Katalog",
    desc: "Menambah dan mengelola produk",
    steps: [
      "Draft = belum tampil di storefront. Published = live untuk customer.",
      "Isi stok jika terbatas, atau kosongkan untuk stok unlimited.",
      "Harga coret (compare price) menunjukkan diskon — ditampilkan tercoret di storefront.",
      "Berat & dimensi opsional — dipakai untuk hitung ongkir otomatis (Pro+).",
    ],
  },
  {
    id: "pesanan",
    icon: "shopping_cart",
    title: "Pesanan & Customer",
    desc: "Kelola pesanan dari WhatsApp atau checkout",
    steps: [
      "Starter: customer pesan via WhatsApp, Anda catat pesanan manual di menu Pesanan.",
      "Pro/Business: checkout online — pesanan otomatis masuk saat customer bayar.",
      "Update status pesanan: pending → paid → packed → shipped → delivered.",
      "Menu Pelanggan menampilkan semua customer yang pernah memesan.",
    ],
  },
  {
    id: "storefront",
    icon: "palette",
    title: "Storefront Editor",
    desc: "Kustomisasi tampilan toko",
    steps: [
      "Sections: konten hero (headline, gambar, CTA), produk pilihan, dan footer.",
      "Theme: pilih template dan warna brand. Upload logo di section Header.",
      "Pages: atur halaman yang muncul di navbar (Shop, FAQ, Lacak Pesanan).",
      "Preview real-time — lihat perubahan langsung di panel kanan.",
    ],
  },
  {
    id: "pembayaran",
    icon: "payment",
    title: "Pembayaran (Pro+)",
    desc: "Checkout online dan metode bayar",
    steps: [
      "Starter: tidak ada checkout online — customer pesan via WhatsApp.",
      "Pro/Business: aktifkan metode pembayaran di menu Pembayaran (bank transfer, QRIS).",
      "Customer checkout → pilih metode bayar → konfirmasi → pesanan masuk otomatis.",
      "COD (bayar di tempat) bisa diaktifkan sebagai opsi tambahan.",
    ],
  },
  {
    id: "upgrade",
    icon: "workspace_premium",
    title: "Upgrade Plan",
    desc: "Lebih banyak fitur untuk bisnis berkembang",
    steps: [
      "Buka menu Tagihan untuk lihat perbandingan paket dan upgrade.",
      "Pro: checkout online, lacak pesanan, voucher, analitik, multi-template, 100 produk, 5 staff.",
      "Business: unlimited semua, API access, white-label, priority support.",
      "Pembayaran upgrade via Midtrans (transfer bank, e-wallet, QRIS).",
    ],
  },
];

export default async function HelpPage() {
  const tenants = await adminListTenants();
  const tenant = tenants[0];
  const quota = tenant ? await getTenantQuota(tenant.id) : null;
  const isFreePlan = !quota || quota.planId === "starter" || quota.planId === "free";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Help Center</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Panduan dan dokumentasi untuk mengelola toko Anda.
        </p>
      </div>

      <div className="bg-primary-container/10 rounded-2xl border border-primary/20 p-6 shadow-card">
        <div className="flex items-start gap-4">
          <span className="material-symbols-outlined text-primary text-[36px]">support_agent</span>
          <div className="flex-1">
            <h2 className="text-title-lg text-on-surface font-bold">Butuh Bantuan?</h2>
            <p className="text-body-md text-on-surface-variant mt-1">
              {isFreePlan
                ? "Plan gratis mendapat dukungan melalui email."
                : "Plan aktif Anda mendapat email support, chat support, dan live WhatsApp."}
            </p>
            <div className="flex flex-wrap gap-3 mt-4">
              <a
                href="mailto:support@midsite.id"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-body-md font-semibold hover:bg-primary/90 transition-all shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">mail</span>
                Email Support
              </a>

              {isFreePlan ? (
                <>
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-outline-variant/50 text-on-surface-variant/50 text-body-md cursor-not-allowed">
                    <span className="material-symbols-outlined text-[18px]">lock</span>
                    Chat Support
                  </span>
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-outline-variant/50 text-on-surface-variant/50 text-body-md cursor-not-allowed">
                    <span className="material-symbols-outlined text-[18px]">lock</span>
                    Live WhatsApp
                  </span>
                </>
              ) : (
                <>
                  <a href="/support" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-body-md font-medium hover:bg-surface-container transition-all">
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                    Chat Support
                  </a>
                  <a
                    href="https://wa.me/6281234567890"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-outline-variant text-on-surface text-body-md font-medium hover:bg-surface-container transition-all"
                  >
                    <span className="material-symbols-outlined text-[18px]">call</span>
                    Live WhatsApp
                  </a>
                </>
              )}
            </div>
            <p className="text-label-sm text-on-surface-variant mt-3">
              support@midsite.id - Respon {isFreePlan ? "1x24 jam" : "prioritas pada jam kerja"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {HELP_TOPICS.map((topic) => (
          <a
            key={topic.id}
            href={`#${topic.id}`}
            className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card hover:shadow-card-hover transition-all group"
          >
            <span className="material-symbols-outlined text-primary text-[32px] group-hover:scale-110 transition-transform">{topic.icon}</span>
            <h3 className="text-title-lg text-on-surface mt-4">{topic.title}</h3>
            <p className="text-body-md text-on-surface-variant mt-1">{topic.desc}</p>
          </a>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {HELP_TOPICS.map((topic) => (
          <details
            key={topic.id}
            id={topic.id}
            className="group scroll-mt-24 bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-[28px]">{topic.icon}</span>
                <div>
                  <h2 className="text-title-lg text-on-surface font-bold">{topic.title}</h2>
                  <p className="text-body-md text-on-surface-variant mt-1">{topic.desc}</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant transition-transform group-open:rotate-180">expand_more</span>
            </summary>
            <ol className="space-y-3 border-t border-outline-variant/20 p-6">
              {topic.steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-body-md text-on-surface-variant">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-label-sm font-semibold">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>

    </div>
  );
}
