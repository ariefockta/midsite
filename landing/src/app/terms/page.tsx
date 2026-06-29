import type { Metadata } from "next";

export const metadata: Metadata = { title: "Syarat dan Ketentuan — Midsite" };

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-[#fafcff]">
      <div className="max-w-3xl mx-auto px-4 md:px-10 py-16 md:py-24">
        <article className="space-y-8">
          <header>
            <h1 className="text-3xl font-bold text-[#181c20]">Syarat dan Ketentuan</h1>
            <p className="mt-2 text-sm text-[#6f797a]">Terakhir diperbarui: 1 Juni 2026</p>
          </header>
          <div className="space-y-6 text-base leading-relaxed text-[#3e494a]">
            <p>Syarat dan Ketentuan ini mengatur penggunaan platform Midsite oleh PT Midsite Teknologi Indonesia.</p>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">1. Pendaftaran Akun</h2>
              <ul className="list-disc pl-6 space-y-1.5">
                <li>Berusia minimal 18 tahun.</li>
                <li>Memberikan informasi akurat saat pendaftaran.</li>
                <li>Menjaga kerahasiaan kredensial akun.</li>
                <li>Bertanggung jawab atas semua aktivitas pada akun.</li>
              </ul>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">2. Penggunaan Layanan</h2>
              <p>Anda dilarang menjual produk ilegal, melakukan penipuan, menyalahgunakan infrastruktur, atau mendistribusikan malware.</p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">3. Pembayaran & Langganan</h2>
              <ul className="list-disc pl-6 space-y-1.5">
                <li>Paket Starter gratis dengan batasan fitur.</li>
                <li>Paket berbayar ditagih bulanan, perpanjangan otomatis.</li>
                <li>Refund dalam 7 hari pertama untuk pengguna baru.</li>
                <li>Kegagalan bayar = downgrade ke Starter setelah 7 hari.</li>
              </ul>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">4. Konten Pengguna</h2>
              <p>Anda mempertahankan kepemilikan konten. Midsite mendapat lisensi non-eksklusif untuk menampilkan konten sejauh diperlukan.</p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">5. Pengakhiran</h2>
              <p>Anda dapat membatalkan kapan saja. Setelah pengakhiran, 30 hari untuk ekspor data sebelum dihapus permanen.</p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">6. Hukum yang Berlaku</h2>
              <p>Tunduk pada hukum Republik Indonesia. Sengketa diselesaikan melalui BANI di Jakarta.</p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">7. Kontak</h2>
              <p>Email: <a href="mailto:legal@midsite.id" className="text-[#00535b] hover:underline">legal@midsite.id</a></p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
