const HELP_TOPICS = [
  { icon: "rocket_launch", title: "Memulai", desc: "Panduan setup toko pertama kali" },
  { icon: "inventory_2", title: "Produk & Katalog", desc: "Cara menambah dan mengelola produk" },
  { icon: "shopping_cart", title: "Pesanan", desc: "Proses fulfillment dan pengiriman" },
  { icon: "palette", title: "Storefront Editor", desc: "Kustomisasi tampilan toko" },
  { icon: "payment", title: "Pembayaran", desc: "Setup Midtrans dan metode bayar" },
  { icon: "local_shipping", title: "Pengiriman", desc: "Integrasi kurir Indonesia" },
];

export default function HelpPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Help Center</h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Panduan dan dokumentasi untuk mengelola toko Anda.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
          search
        </span>
        <input
          type="text"
          placeholder="Cari bantuan..."
          className="w-full pl-12 pr-4 py-3.5 rounded-full border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
        />
      </div>

      {/* Topics grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {HELP_TOPICS.map((t) => (
          <div
            key={t.title}
            className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card hover:shadow-card-hover transition-all cursor-pointer group"
          >
            <span className="material-symbols-outlined text-primary text-[32px] group-hover:scale-110 transition-transform">
              {t.icon}
            </span>
            <h3 className="text-title-lg text-on-surface mt-4">{t.title}</h3>
            <p className="text-body-md text-on-surface-variant mt-1">{t.desc}</p>
          </div>
        ))}
      </div>

      {/* Contact */}
      <div className="bg-primary-container/10 rounded-2xl border border-primary/20 p-6 flex items-center gap-4">
        <span className="material-symbols-outlined text-primary text-[32px]">support_agent</span>
        <div>
          <h3 className="text-body-lg font-semibold text-on-surface">Butuh bantuan lebih?</h3>
          <p className="text-body-md text-on-surface-variant">
            Hubungi tim support kami di support@midsite.id
          </p>
        </div>
      </div>
    </div>
  );
}
