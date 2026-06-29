import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kebijakan Privasi — Midsite" };

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#fafcff]">
      <div className="max-w-3xl mx-auto px-4 md:px-10 py-16 md:py-24">
        <article className="space-y-8">
          <header>
            <h1 className="text-3xl font-bold text-[#181c20]">Kebijakan Privasi</h1>
            <p className="mt-2 text-sm text-[#6f797a]">Terakhir diperbarui: 1 Juni 2026</p>
          </header>
          <div className="space-y-6 text-base leading-relaxed text-[#3e494a]">
            <p>Kebijakan Privasi ini menjelaskan bagaimana PT Midsite Teknologi Indonesia (&ldquo;Midsite&rdquo;, &ldquo;kami&rdquo;) mengumpulkan, menggunakan, menyimpan, dan melindungi informasi pribadi Anda saat menggunakan platform kami.</p>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">1. Pengumpulan Data</h2>
              <p>Kami mengumpulkan informasi berikut:</p>
              <ul className="list-disc pl-6 space-y-1.5">
                <li><strong>Data Akun:</strong> Nama, email, nomor telepon, nama bisnis.</li>
                <li><strong>Data Toko:</strong> Produk, harga, gambar, pengaturan toko.</li>
                <li><strong>Data Transaksi:</strong> Riwayat pesanan, pembayaran, pengiriman.</li>
                <li><strong>Data Teknis:</strong> IP, browser, perangkat, log akses.</li>
              </ul>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">2. Penggunaan Data</h2>
              <ul className="list-disc pl-6 space-y-1.5">
                <li>Menyediakan dan meningkatkan layanan platform.</li>
                <li>Memproses transaksi dan notifikasi pesanan.</li>
                <li>Memberikan dukungan teknis.</li>
                <li>Menganalisis penggunaan platform.</li>
                <li>Memenuhi kewajiban hukum.</li>
              </ul>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">3. Keamanan</h2>
              <p>Kami menerapkan enkripsi TLS/SSL, role-based access control, audit keamanan berkala, dan backup otomatis.</p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">4. Hak Pengguna</h2>
              <p>Anda dapat mengakses, memperbaiki, menghapus, atau membatasi pemrosesan data pribadi Anda kapan saja.</p>
            </section>
            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">5. Kontak</h2>
              <p>Email: <a href="mailto:privacy@midsite.id" className="text-[#00535b] hover:underline">privacy@midsite.id</a></p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
