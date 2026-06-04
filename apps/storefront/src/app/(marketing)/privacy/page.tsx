import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-[#181c20]">
          Kebijakan Privasi
        </h1>
        <p className="mt-2 text-sm text-[#6f797a]">
          Terakhir diperbarui: 1 Juni 2026
        </p>
      </header>

      <div className="space-y-6 text-base leading-relaxed text-[#3e494a]">
        <p>
          Kebijakan Privasi ini menjelaskan bagaimana PT Midsite Teknologi
          Indonesia (&ldquo;Midsite&rdquo;, &ldquo;kami&rdquo;) mengumpulkan,
          menggunakan, menyimpan, dan melindungi informasi pribadi Anda saat
          menggunakan platform kami. Dengan mengakses atau menggunakan layanan
          Midsite, Anda menyetujui praktik yang dijelaskan dalam kebijakan ini.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            1. Pengumpulan Data
          </h2>
          <p>Kami mengumpulkan informasi berikut saat Anda menggunakan platform:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong>Data Akun:</strong> Nama, alamat email, nomor telepon, dan
              nama bisnis saat Anda mendaftar.
            </li>
            <li>
              <strong>Data Toko:</strong> Informasi produk, harga, gambar, dan
              pengaturan toko yang Anda masukkan.
            </li>
            <li>
              <strong>Data Transaksi:</strong> Riwayat pesanan, pembayaran, dan
              pengiriman yang diproses melalui platform.
            </li>
            <li>
              <strong>Data Teknis:</strong> Alamat IP, jenis browser, perangkat,
              dan log akses untuk keamanan dan analitik.
            </li>
            <li>
              <strong>Data Pelanggan Toko:</strong> Informasi pembeli yang
              melakukan transaksi di toko merchant kami.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            2. Penggunaan Data
          </h2>
          <p>Informasi yang kami kumpulkan digunakan untuk:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Menyediakan, memelihara, dan meningkatkan layanan platform.</li>
            <li>Memproses transaksi dan mengirimkan notifikasi terkait pesanan.</li>
            <li>Memberikan dukungan teknis dan layanan pelanggan.</li>
            <li>
              Mengirimkan informasi produk, pembaruan fitur, dan komunikasi
              pemasaran (dengan persetujuan Anda).
            </li>
            <li>Menganalisis penggunaan platform untuk peningkatan layanan.</li>
            <li>Memenuhi kewajiban hukum dan regulasi yang berlaku.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            3. Penyimpanan
          </h2>
          <p>
            Data Anda disimpan di server yang berlokasi di Indonesia dan
            Singapura dengan standar keamanan industri. Kami menyimpan data
            selama akun Anda aktif atau selama diperlukan untuk menyediakan
            layanan. Setelah akun dihapus, data akan dihapus dalam waktu 30 hari
            kerja, kecuali data yang wajib disimpan berdasarkan peraturan
            perundang-undangan.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">4. Keamanan</h2>
          <p>
            Kami menerapkan langkah-langkah keamanan teknis dan organisasi untuk
            melindungi data Anda, termasuk:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Enkripsi data saat transit (TLS/SSL) dan saat disimpan (AES-256).</li>
            <li>Akses terbatas berdasarkan peran (role-based access control).</li>
            <li>Audit keamanan berkala dan pengujian penetrasi.</li>
            <li>Backup data otomatis dengan redundansi geografis.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            5. Hak Pengguna
          </h2>
          <p>Anda memiliki hak untuk:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong>Mengakses:</strong> Meminta salinan data pribadi yang kami
              simpan tentang Anda.
            </li>
            <li>
              <strong>Memperbaiki:</strong> Memperbarui atau mengoreksi data yang
              tidak akurat.
            </li>
            <li>
              <strong>Menghapus:</strong> Meminta penghapusan data pribadi Anda
              (dengan batasan tertentu).
            </li>
            <li>
              <strong>Membatasi:</strong> Membatasi pemrosesan data Anda dalam
              kondisi tertentu.
            </li>
            <li>
              <strong>Menarik Persetujuan:</strong> Membatalkan persetujuan yang
              sebelumnya diberikan untuk pemrosesan data.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">
            6. Perubahan Kebijakan
          </h2>
          <p>
            Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu.
            Perubahan material akan diberitahukan melalui email atau notifikasi
            di platform minimal 14 hari sebelum berlaku efektif. Penggunaan
            layanan secara terus-menerus setelah perubahan berlaku dianggap
            sebagai persetujuan terhadap kebijakan yang diperbarui.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#181c20]">7. Kontak</h2>
          <p>
            Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini atau
            ingin menggunakan hak Anda terkait data pribadi, silakan hubungi
            kami:
          </p>
          <ul className="list-none space-y-1.5">
            <li>
              <strong>Email:</strong>{" "}
              <a
                href="mailto:privacy@midsite.com"
                className="text-[#00535b] hover:underline"
              >
                privacy@midsite.com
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
