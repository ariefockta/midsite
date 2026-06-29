import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kebijakan Refund — Midsite" };

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-[#fafcff]">
      <div className="max-w-3xl mx-auto px-4 md:px-10 py-16 md:py-24">
        <article className="space-y-8">
          <header>
            <h1 className="text-3xl font-bold text-[#181c20]">Kebijakan Refund</h1>
            <p className="mt-2 text-sm text-[#6f797a]">Terakhir diperbarui: 29 Juni 2026</p>
          </header>

          <div className="space-y-6 text-base leading-relaxed text-[#3e494a]">
            <p>
              Kebijakan ini menjelaskan proses pengembalian dana untuk pembelian paket berbayar Midsite.
              Midsite menjual layanan berlangganan SaaS untuk pembuatan dan pengelolaan toko online.
            </p>

            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">1. Masa Refund</h2>
              <p>
                Pengguna baru dapat mengajukan refund dalam waktu 7 hari kalender sejak transaksi paket berbayar pertama berhasil,
                selama akun tidak melanggar Syarat dan Ketentuan Midsite.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">2. Kondisi yang Tidak Dapat Direfund</h2>
              <ul className="list-disc pl-6 space-y-1.5">
                <li>Perpanjangan langganan setelah periode awal.</li>
                <li>Biaya layanan pihak ketiga seperti payment gateway, domain, atau pengiriman.</li>
                <li>Akun yang digunakan untuk aktivitas penipuan, pelanggaran hukum, atau penyalahgunaan layanan.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">3. Cara Mengajukan Refund</h2>
              <p>
                Kirim email ke <a href="mailto:support@midsite.id" className="text-[#00535b] hover:underline">support@midsite.id</a>{" "}
                dengan subjek <strong>Permintaan Refund Midsite</strong>, sertakan email akun, nomor invoice, tanggal pembayaran,
                dan alasan pengajuan refund.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">4. Waktu Proses</h2>
              <p>
                Tim Midsite akan meninjau permintaan dalam 3 hari kerja. Jika disetujui, refund diproses melalui kanal pembayaran
                yang digunakan saat transaksi awal sesuai ketentuan payment gateway.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-semibold text-[#181c20]">5. Kontak</h2>
              <p>
                Untuk pertanyaan terkait refund, hubungi{" "}
                <a href="mailto:support@midsite.id" className="text-[#00535b] hover:underline">support@midsite.id</a>.
              </p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
