import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Syarat dan Ketentuan",
};

export default function TermsOfServicePage() {
  return (
    <article className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-[#181c20]">
          Syarat dan Ketentuan
        </h1>
        <p className="mt-2 text-sm text-[#6f797a]">
          Terakhir diperbarui: 1 Juni 2026
        </p>
      </header>

      <div className="space-y-6 text-base leading-relaxed text-[#3e494a]">
        <p>
          Syarat dan Ketentuan ini mengatur penggunaan platform Midsite yang
          disediakan oleh PT Midsite Teknologi Indonesia. Dengan mendaftar atau
          menggunakan layanan kami, Anda menyatakan telah membaca, memahami, dan
          menyetujui seluruh syarat yang tercantum di bawah ini.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">1. Definisi</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong>&ldquo;Platform&rdquo;</strong> merujuk pada layanan
              e-commerce SaaS Midsite, termasuk website, aplikasi, dan API.
            </li>
            <li>
              <strong>&ldquo;Merchant&rdquo;</strong> adalah pengguna yang
              mendaftar untuk membuat dan mengelola toko online di platform.
            </li>
            <li>
              <strong>&ldquo;Pembeli&rdquo;</strong> adalah pengunjung atau
              pelanggan yang melakukan transaksi di toko merchant.
            </li>
            <li>
              <strong>&ldquo;Konten&rdquo;</strong> mencakup teks, gambar, video,
              dan materi lain yang diunggah ke platform.
            </li>
            <li>
              <strong>&ldquo;Layanan&rdquo;</strong> mencakup seluruh fitur yang
              disediakan sesuai paket berlangganan yang dipilih.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            2. Pendaftaran Akun
          </h2>
          <p>Untuk menggunakan layanan Midsite, Anda harus:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Berusia minimal 18 tahun atau memiliki izin wali yang sah.</li>
            <li>Memberikan informasi yang akurat dan lengkap saat pendaftaran.</li>
            <li>Menjaga kerahasiaan kredensial akun Anda.</li>
            <li>
              Bertanggung jawab penuh atas semua aktivitas yang terjadi pada akun
              Anda.
            </li>
          </ul>
          <p>
            Kami berhak menangguhkan atau menghapus akun yang melanggar ketentuan
            ini tanpa pemberitahuan sebelumnya.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            3. Penggunaan Layanan
          </h2>
          <p>Anda setuju untuk menggunakan platform hanya untuk tujuan yang sah dan sesuai hukum Indonesia. Anda dilarang:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Menjual produk ilegal, palsu, atau melanggar hak kekayaan intelektual.</li>
            <li>Menggunakan platform untuk penipuan, pencucian uang, atau aktivitas ilegal lainnya.</li>
            <li>Menyalahgunakan infrastruktur platform (DDoS, scraping berlebihan, dll).</li>
            <li>Mendistribusikan malware atau konten berbahaya melalui toko Anda.</li>
            <li>Menggunakan subdomain Midsite untuk menyesatkan konsumen.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            4. Pembayaran &amp; Langganan
          </h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              Paket Starter tersedia gratis dengan batasan fitur. Paket berbayar
              ditagihkan secara bulanan.
            </li>
            <li>
              Pembayaran diproses melalui payment gateway pihak ketiga (Midtrans).
              Midsite tidak menyimpan data kartu kredit Anda.
            </li>
            <li>
              Langganan diperpanjang otomatis kecuali dibatalkan sebelum tanggal
              perpanjangan.
            </li>
            <li>
              Refund hanya diberikan dalam 7 hari pertama sejak pembayaran untuk
              pengguna baru yang belum menerima pesanan.
            </li>
            <li>
              Kegagalan pembayaran akan mengakibatkan downgrade ke paket Starter
              setelah 7 hari masa tenggang.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            5. Konten Pengguna
          </h2>
          <p>
            Anda mempertahankan kepemilikan atas seluruh konten yang Anda unggah
            ke platform. Dengan mengunggah konten, Anda memberikan Midsite lisensi
            non-eksklusif untuk menampilkan, menyimpan, dan mendistribusikan
            konten tersebut sejauh diperlukan untuk menyediakan layanan.
          </p>
          <p>Anda bertanggung jawab memastikan bahwa konten Anda:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Tidak melanggar hak cipta, merek dagang, atau hak pihak ketiga.</li>
            <li>Tidak mengandung konten pornografi, kekerasan, atau ujaran kebencian.</li>
            <li>Sesuai dengan peraturan perundang-undangan Indonesia.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            6. Pembatasan
          </h2>
          <p>
            Setiap paket memiliki batasan penggunaan (jumlah produk, staff,
            domain, dll) sesuai yang tercantum di halaman pricing. Penggunaan
            yang melebihi batas paket akan memerlukan upgrade. Midsite berhak
            membatasi akses jika terdeteksi penyalahgunaan sumber daya yang
            berdampak pada pengguna lain.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            7. Pengakhiran
          </h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              Anda dapat menghentikan langganan kapan saja melalui pengaturan
              akun. Akses berlanjut hingga akhir periode yang telah dibayar.
            </li>
            <li>
              Midsite dapat mengakhiri akun Anda jika terjadi pelanggaran berat
              terhadap Syarat dan Ketentuan ini.
            </li>
            <li>
              Setelah pengakhiran, Anda memiliki waktu 30 hari untuk mengekspor
              data Anda sebelum dihapus permanen.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            8. Batasan Tanggung Jawab
          </h2>
          <p>
            Midsite menyediakan layanan &ldquo;sebagaimana adanya&rdquo; (as is).
            Kami berusaha menjaga uptime 99.9% namun tidak menjamin layanan bebas
            gangguan. Midsite tidak bertanggung jawab atas:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Kerugian tidak langsung, insidental, atau konsekuensial.</li>
            <li>Kehilangan data akibat kelalaian pengguna.</li>
            <li>Sengketa antara merchant dan pembeli.</li>
            <li>Gangguan layanan pihak ketiga (payment gateway, kurir, dll).</li>
          </ul>
          <p>
            Total tanggung jawab Midsite tidak melebihi jumlah yang Anda bayarkan
            dalam 12 bulan terakhir.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            9. Hukum yang Berlaku
          </h2>
          <p>
            Syarat dan Ketentuan ini tunduk pada hukum Republik Indonesia.
            Sengketa yang tidak dapat diselesaikan secara musyawarah akan
            diselesaikan melalui Badan Arbitrase Nasional Indonesia (BANI) di
            Jakarta.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">10. Kontak</h2>
          <p>
            Untuk pertanyaan mengenai Syarat dan Ketentuan ini, hubungi kami:
          </p>
          <ul className="list-none space-y-1.5">
            <li>
              <strong>Email:</strong>{" "}
              <a
                href="mailto:legal@midsite.com"
                className="text-[#00535b] hover:underline"
              >
                legal@midsite.com
              </a>
            </li>
            <li>
              <strong>Alamat:</strong> Jl. Sudirman No. 123, Jakarta Selatan
              12190, Indonesia
            </li>
            <li>
              <strong>Telepon:</strong> +62 21 5555 1234
            </li>
          </ul>
        </section>
      </div>
    </article>
  );
}
