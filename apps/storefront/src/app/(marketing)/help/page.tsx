import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pusat Bantuan",
};

const CATEGORIES = [
  {
    icon: "rocket_launch",
    title: "Memulai",
    questions: [
      { q: "Bagaimana cara membuat toko pertama saya?", id: "buat-toko" },
      { q: "Bagaimana cara memilih dan mengganti template?", id: "template" },
      { q: "Bagaimana cara menghubungkan domain sendiri?", id: "domain" },
      { q: "Berapa lama proses setup toko?", id: "setup-time" },
    ],
  },
  {
    icon: "inventory_2",
    title: "Produk & Inventori",
    questions: [
      { q: "Bagaimana cara menambah produk baru?", id: "tambah-produk" },
      { q: "Bagaimana cara mengatur varian produk (ukuran, warna)?", id: "varian" },
      { q: "Bagaimana cara import produk dari CSV?", id: "import-csv" },
      { q: "Bagaimana cara mengatur stok dan notifikasi stok habis?", id: "stok" },
    ],
  },
  {
    icon: "local_shipping",
    title: "Pesanan & Pengiriman",
    questions: [
      { q: "Bagaimana cara memproses pesanan baru?", id: "proses-pesanan" },
      { q: "Kurir apa saja yang terintegrasi?", id: "kurir" },
      { q: "Bagaimana cara cetak label pengiriman?", id: "label" },
      { q: "Bagaimana jika pembeli ingin retur atau refund?", id: "retur" },
    ],
  },
  {
    icon: "payments",
    title: "Pembayaran",
    questions: [
      { q: "Metode pembayaran apa saja yang tersedia?", id: "metode-bayar" },
      { q: "Bagaimana cara mengaktifkan pembayaran QRIS?", id: "qris" },
      { q: "Kapan dana masuk ke rekening saya?", id: "settlement" },
      { q: "Berapa biaya transaksi yang dikenakan?", id: "fee" },
    ],
  },
  {
    icon: "shield_person",
    title: "Akun & Keamanan",
    questions: [
      { q: "Bagaimana cara mengganti password?", id: "password" },
      { q: "Bagaimana cara menambah staff ke toko saya?", id: "staff" },
      { q: "Bagaimana cara mengaktifkan verifikasi dua langkah?", id: "2fa" },
      { q: "Bagaimana cara menghapus akun saya?", id: "hapus-akun" },
    ],
  },
];

export default function HelpCenterPage() {
  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-bold text-[#181c20]">Pusat Bantuan</h1>
        <p className="mt-2 text-base text-[#3e494a]">
          Temukan jawaban untuk pertanyaan umum tentang penggunaan Midsite.
        </p>
      </header>

      {/* Search bar (visual only) */}
      <div className="relative">
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-[#6f797a]">
          search
        </span>
        <input
          type="text"
          placeholder="Cari pertanyaan atau topik..."
          className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-[#bec8ca]/40 bg-[#f7f9ff] text-sm text-[#181c20] placeholder:text-[#6f797a] focus:outline-none focus:border-[#00535b] focus:ring-1 focus:ring-[#00535b]/20 transition-colors"
          readOnly
        />
      </div>

      {/* Categories */}
      <div className="space-y-8">
        {CATEGORIES.map((category) => (
          <section key={category.title} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#006d77]/8 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px] text-[#00535b]">
                  {category.icon}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-[#181c20]">
                {category.title}
              </h2>
            </div>
            <div className="space-y-1 pl-[52px]">
              {category.questions.map((item) => (
                <details key={item.id} id={item.id} className="group">
                  <summary className="flex items-center justify-between py-2.5 cursor-pointer text-[15px] text-[#3e494a] hover:text-[#00535b] transition-colors">
                    <span>{item.q}</span>
                    <span className="material-symbols-outlined text-[18px] text-[#6f797a] group-open:rotate-180 transition-transform shrink-0 ml-3">
                      expand_more
                    </span>
                  </summary>
                  <div className="pb-3 text-sm text-[#6f797a] leading-relaxed">
                    Informasi detail untuk topik ini akan segera tersedia.
                    Silakan hubungi tim support kami jika Anda membutuhkan
                    bantuan segera.
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Contact Section */}
      <section className="mt-12 p-6 rounded-2xl border border-[#bec8ca]/30 bg-[#f7f9ff]">
        <h2 className="text-xl font-semibold text-[#181c20]">
          Masih butuh bantuan?
        </h2>
        <p className="mt-2 text-sm text-[#3e494a] leading-relaxed">
          Tim support kami siap membantu Anda. Hubungi kami melalui channel
          berikut:
        </p>
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="mailto:support@midsite.com"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#bec8ca]/30 bg-white hover:border-[#00535b]/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[#00535b]">
              mail
            </span>
            <div>
              <p className="text-sm font-medium text-[#181c20]">Email</p>
              <p className="text-xs text-[#6f797a]">support@midsite.com</p>
            </div>
          </a>
          <a
            href="https://wa.me/6281234567890"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#bec8ca]/30 bg-white hover:border-[#00535b]/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[#00535b]">
              chat
            </span>
            <div>
              <p className="text-sm font-medium text-[#181c20]">WhatsApp</p>
              <p className="text-xs text-[#6f797a]">+62 812-3456-7890</p>
            </div>
          </a>
        </div>
        <p className="mt-4 text-xs text-[#6f797a]">
          Jam operasional: Senin–Jumat, 09.00–18.00 WIB. Paket Pro ke atas
          mendapat priority response.
        </p>
      </section>
    </div>
  );
}
