import type { Metadata } from "next";

export const metadata: Metadata = { title: "Help Center — Midsite" };

const TOPICS = [
  {
    id: "memulai",
    icon: "rocket_launch",
    title: "Memulai",
    desc: "Buat akun, pilih paket, dan siapkan toko pertama.",
    steps: [
      "Daftar melalui tombol Coba Gratis dan verifikasi email Anda.",
      "Isi nama toko serta subdomain yang akan digunakan pelanggan.",
      "Pilih template, warna brand, dan lengkapi informasi toko.",
      "Tambahkan produk pertama lalu buka storefront untuk mengecek hasilnya.",
    ],
  },
  {
    id: "produk",
    icon: "inventory_2",
    title: "Produk & Katalog",
    desc: "Kelola produk, foto, kategori, harga, varian, dan stok.",
    steps: [
      "Buka menu Produk lalu pilih Tambah Produk.",
      "Isi judul, SKU, harga, kategori, deskripsi, dan gambar produk.",
      "Tambahkan varian seperti ukuran atau warna jika diperlukan.",
      "Aktifkan Publikasikan agar produk muncul di storefront.",
    ],
  },
  {
    id: "pesanan",
    icon: "shopping_cart",
    title: "Pesanan & Fulfillment",
    desc: "Proses pesanan dari pembayaran sampai diterima pelanggan.",
    steps: [
      "Pesanan baru masuk dengan status Menunggu Bayar.",
      "Setelah pembayaran terkonfirmasi, siapkan dan kemas barang.",
      "Ubah status menjadi Dikirim saat paket diserahkan ke kurir.",
      "Tandai Diterima setelah pengiriman selesai.",
    ],
  },
  {
    id: "editor",
    icon: "palette",
    title: "Storefront Editor",
    desc: "Atur tampilan toko tanpa coding.",
    steps: [
      "Pilih template yang sesuai dengan karakter bisnis.",
      "Atur warna utama dan warna aksen brand.",
      "Edit headline, subtitle, tombol, gambar hero, dan produk pilihan.",
      "Periksa preview desktop dan mobile sebelum menyimpan perubahan.",
    ],
  },
  {
    id: "pembayaran",
    icon: "payments",
    title: "Pembayaran",
    desc: "Terima pembayaran melalui kanal yang disediakan Midtrans.",
    steps: [
      "Aktifkan akun Midtrans sesuai panduan onboarding.",
      "Lakukan transaksi percobaan menggunakan mode sandbox.",
      "Pastikan webhook Midtrans mengarah ke endpoint toko Anda.",
      "Status pesanan diperbarui otomatis saat pembayaran berhasil atau dibatalkan.",
    ],
  },
  {
    id: "pengiriman",
    icon: "local_shipping",
    title: "Pengiriman",
    desc: "Hitung ongkir dan proses pengiriman pesanan.",
    steps: [
      "Lengkapi alamat asal toko agar ongkir dapat dihitung.",
      "Pelanggan memilih layanan kurir saat checkout.",
      "Kemas pesanan dan masukkan informasi pengiriman jika tersedia.",
      "Ubah status pesanan menjadi Dikirim untuk mengirim notifikasi pelanggan.",
    ],
  },
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-[#fafcff]">
      <div className="max-w-4xl mx-auto px-4 md:px-10 py-16 md:py-24">
        <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#00535b] hover:underline">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Kembali ke Midsite
        </a>
        <h1 className="mt-6 text-3xl font-bold text-[#181c20]">Help Center</h1>
        <p className="mt-2 text-base text-[#3e494a]">Panduan mengelola toko online Anda di Midsite.</p>

        <div className="mt-8 p-6 rounded-2xl bg-[#e8f4f5] border border-[#006d77]/15">
          <h2 className="text-lg font-semibold text-[#181c20]">Butuh Bantuan Langsung?</h2>
          <p className="text-sm text-[#3e494a] mt-1">Hubungi tim Midsite melalui email.</p>
          <a href="mailto:info@midsite.id" className="mt-3 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00535b] text-white text-sm font-semibold hover:bg-[#006d77] transition-colors">
            <span className="material-symbols-outlined text-[18px]">mail</span>
            info@midsite.id
          </a>
        </div>

        <div className="mt-10 space-y-3">
          {TOPICS.map((topic) => (
            <details key={topic.id} id={topic.id} className="group scroll-mt-24 rounded-2xl border border-[#bec8ca]/25 bg-white">
              <summary className="flex cursor-pointer list-none items-center gap-4 p-5 md:p-6">
                <span className="material-symbols-outlined text-[#00535b] text-[28px]">{topic.icon}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base md:text-lg font-bold text-[#181c20]">{topic.title}</h2>
                  <p className="mt-1 text-sm text-[#3e494a]">{topic.desc}</p>
                </div>
                <span className="material-symbols-outlined text-[#00535b] transition-transform group-open:rotate-180">expand_more</span>
              </summary>
              <div className="border-t border-[#bec8ca]/20 px-5 pb-6 md:px-6">
                  <ol className="mt-5 space-y-3">
                    {topic.steps.map((step, index) => (
                      <li key={step} className="flex gap-3 text-sm leading-relaxed text-[#3e494a]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e8f4f5] text-xs font-bold text-[#00535b]">
                          {index + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
              </div>
            </details>
          ))}
        </div>
      </div>
    </main>
  );
}
