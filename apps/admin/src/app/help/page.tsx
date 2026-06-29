import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota } from "@/lib/quota";

const HELP_TOPICS = [
  {
    id: "memulai",
    icon: "rocket_launch",
    title: "Memulai",
    desc: "Setup toko pertama kali",
    steps: [
      "Lengkapi profil toko di Settings, termasuk nama toko, kontak, dan alamat operasional.",
      "Tambahkan produk pertama dari menu Produk, lalu isi varian harga dan stok.",
      "Buka Storefront Editor untuk mengatur hero, halaman, tema, dan produk pilihan.",
      "Cek preview toko sebelum publish agar tampilan desktop dan mobile sudah sesuai.",
    ],
  },
  {
    id: "produk",
    icon: "inventory_2",
    title: "Produk & Katalog",
    desc: "Menambah dan mengelola produk",
    steps: [
      "Gunakan status Draft untuk produk yang belum siap dijual.",
      "Isi deskripsi singkat, harga, stok, dan gambar agar katalog terlihat konsisten.",
      "Produk published otomatis bisa tampil di storefront dan section Featured Products.",
      "Gunakan pencarian produk di topbar untuk menemukan item dengan cepat.",
    ],
  },
  {
    id: "pesanan",
    icon: "shopping_cart",
    title: "Pesanan",
    desc: "Fulfillment dan pengiriman",
    steps: [
      "Pantau pesanan baru dari menu Pesanan dan buka detail untuk melihat item pembelian.",
      "Update status pesanan sesuai proses operasional toko.",
      "Pastikan data pelanggan dan alamat pengiriman sudah lengkap sebelum fulfilment.",
      "Gunakan ekspor data untuk rekap operasional jika plan Anda mendukung.",
    ],
  },
  {
    id: "storefront",
    icon: "palette",
    title: "Storefront Editor",
    desc: "Kustomisasi tampilan toko",
    steps: [
      "Tab Sections dipakai untuk konten halaman seperti header, hero, featured products, dan footer.",
      "Tab Theme dipakai untuk memilih template dan warna brand.",
      "Tab Pages dipakai untuk mengatur halaman yang muncul di navbar storefront.",
      "Gunakan Save Draft untuk menyimpan perubahan, lalu Publish saat tampilan sudah final.",
    ],
  },
  {
    id: "pembayaran",
    icon: "payment",
    title: "Pembayaran",
    desc: "Midtrans dan metode bayar",
    steps: [
      "Pastikan konfigurasi payment gateway sudah diisi di environment dan settings terkait.",
      "Lakukan uji checkout dari storefront sebelum menerima order publik.",
      "Cek halaman pembayaran sukses untuk memastikan status order diperbarui.",
      "Jika payment belum aktif, gunakan mode stub hanya untuk demo atau testing internal.",
    ],
  },
  {
    id: "pengiriman",
    icon: "local_shipping",
    title: "Pengiriman",
    desc: "Kurir dan alamat pelanggan",
    steps: [
      "Pastikan alamat toko dan alamat pelanggan valid sebelum menghitung ongkir.",
      "Gunakan data berat/dimensi produk jika integrasi kurir membutuhkan perhitungan detail.",
      "Simpan nomor resi di proses operasional toko agar pelanggan bisa mendapat update.",
      "Untuk fase awal, komunikasikan estimasi pengiriman dengan jelas di deskripsi toko.",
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

      <div className="relative max-w-lg">
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">search</span>
        <input
          type="text"
          placeholder="Cari bantuan..."
          className="w-full pl-12 pr-4 py-3.5 rounded-full border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
        />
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
