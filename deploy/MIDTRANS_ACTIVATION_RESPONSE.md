# Paket Re-submit Aktivasi Midtrans — Midsite

Tanggal persiapan: 29 Juni 2026

## Ringkasan Perbaikan

Midtrans meminta dua perbaikan:

1. Website perlu diupdate karena produk dan harga masih terlihat dummy.
2. Perlu dokumen flow transaksi berisi screenshot step-by-step dari pemesanan sampai checkout pembayaran Midtrans.

Perbaikan yang sudah dilakukan di landing page `localhost:3003`:

- Harga paket SaaS ditulis eksplisit:
  - Starter: Gratis selamanya.
  - Pro: Rp 99.000/bulan.
  - Business: Rp 299.000/bulan.
- CTA Business disesuaikan menjadi `Pilih Business`, bukan `Hubungi Sales`, agar produk berbayar jelas bisa dipesan.
- Ditambahkan catatan harga bahwa biaya payment gateway dan pengiriman mengikuti ketentuan penyedia masing-masing.
- Brand marquee diganti dari nama brand besar menjadi kategori merchant/segmen UMKM agar tidak terlihat sebagai klaim/testimoni dummy.
- Footer legal ditambah link `Refund Policy`.
- Halaman refund policy ditambahkan di `/refund`.

## Checklist Website Sebelum Kirim Ulang ke Midtrans

Pastikan halaman production nanti menampilkan:

- [ ] Domain production aktif, bukan localhost.
- [ ] Landing page dapat dibuka tanpa login.
- [ ] Pricing terlihat jelas:
  - Starter Gratis.
  - Pro Rp 99.000/bulan.
  - Business Rp 299.000/bulan.
- [ ] Tombol daftar/checkout paket berbayar tersedia dan bekerja.
- [ ] Terms of Service tersedia.
- [ ] Privacy Policy tersedia.
- [ ] Refund Policy tersedia.
- [ ] Kontak support resmi tersedia.
- [ ] Tidak ada teks dummy seperti `lorem`, `dummy`, `test`, `asdf`, `anjay`, atau harga yang tidak masuk akal.
- [ ] Tidak ada produk/layanan yang belum bisa dibeli tetapi ditampilkan sebagai aktif.

## Opsi Deploy Sementara dengan Vercel

Jika domain production belum dibeli, landing page dapat dipublikasikan sementara lewat Vercel agar Midtrans bisa membuka website secara publik.

Status teknis landing saat ini:

- Landing page sudah berhasil dipublikasikan di Vercel.
- Gunakan URL Vercel sebagai URL review sementara untuk Midtrans.
- URL Vercel harus dapat dibuka publik tanpa login.

Konfigurasi Vercel:

- Framework preset: Next.js
- Root directory: `landing`
- Build command: `npm run build`
- Output directory: default Vercel

URL review:

- Boleh memakai URL Vercel seperti `https://midsite.vercel.app` untuk review awal.
- Lebih baik jika memakai custom domain/subdomain sendiri, misalnya `https://midsite.id` atau `https://staging.midsite.id`.
- Jangan kirim URL `localhost` ke Midtrans.

Catatan:

- Vercel ini hanya untuk landing/review produk dan harga.
- Jika Midtrans meminta checkout subscription yang benar-benar live, admin billing flow juga perlu dipublikasikan di URL yang bisa diakses Midtrans.
- Untuk go-live SaaS penuh, tetap butuh hosting aplikasi server-side, database production, webhook URL public, SMTP, backup, dan credential production.

## Dokumen Flow Transaksi yang Diminta Midtrans

Lampirkan PDF atau dokumen gambar berisi screenshot dengan urutan berikut.

Dokumen template flow sudah disiapkan di:

- `deploy/MIDTRANS_TRANSACTION_FLOW.md`

### A. Flow Pembelian Paket SaaS Midsite

1. Landing page Midsite
   - Tampilkan URL production.
   - Tampilkan section harga paket.
   - Pastikan harga Pro/Business terlihat.

2. Klik paket berbayar
   - Klik `Pilih Pro` atau `Pilih Business`.
   - Screenshot halaman login/register atau onboarding.

3. Register/Login merchant
   - Screenshot form register/login.
   - Gunakan data test yang wajar, contoh:
     - Nama: Merchant Test Midsite.
     - Email: merchant.test@[domain-anda].

4. Onboarding toko
   - Screenshot form nama toko, subdomain, nama pemilik, dan nomor telepon.
   - Screenshot pilihan paket dan template.

5. Halaman billing/upgrade
   - Screenshot ringkasan paket yang dipilih.
   - Tampilkan nominal yang sama dengan landing page.

6. Checkout Midtrans Snap
   - Screenshot popup/redirect Midtrans Snap.
   - Tampilkan metode pembayaran yang tersedia.

7. Pembayaran berhasil/pending
   - Screenshot status payment success atau pending.
   - Screenshot invoice/riwayat pembayaran di dashboard merchant jika tersedia.

8. Status subscription aktif
   - Screenshot dashboard admin merchant yang menunjukkan paket aktif.

### B. Flow Transaksi Toko Online Tenant

Untuk v1, pembayaran customer tenant tidak diproses memakai Midtrans Merchant Midsite. Midtrans Merchant Midsite dipakai untuk transaksi subscription tenant ke Midsite. Jika Midtrans meminta alur toko customer, jelaskan bahwa alur ini menggunakan manual payment/COD/QRIS tenant sampai fitur per-tenant payment gateway tersedia.

1. Storefront tenant
   - Screenshot homepage toko.

2. Halaman produk
   - Screenshot produk dengan foto, nama, deskripsi, harga, stok/varian.

3. Keranjang
   - Screenshot produk masuk cart.

4. Checkout
   - Screenshot data customer, alamat, kurir, ongkir, dan total.

5. Metode pembayaran tenant
   - Screenshot opsi Transfer Bank/QRIS Toko atau COD.
   - Tampilkan instruksi bahwa dana customer masuk langsung ke tenant.

6. Order status
   - Screenshot halaman status order `Menunggu Pembayaran`.
   - Screenshot admin tenant menandai order sebagai `paid` setelah verifikasi manual jika diminta.

## Template Email Balasan ke Midtrans

Subjek: Revisi Dokumen Aktivasi Payment Gateway Midtrans — Midsite

Halo Tim Midtrans,

Terima kasih atas review dan informasinya.

Kami sudah melakukan perbaikan pada website Midsite sesuai catatan sebelumnya:

1. Informasi produk dan harga sudah diperbarui agar tidak terlihat dummy.
   - Starter: Gratis.
   - Pro: Rp 99.000/bulan.
   - Business: Rp 299.000/bulan.
   - Kami juga menambahkan catatan biaya pihak ketiga dan halaman Refund Policy.

2. Kami melampirkan dokumen flow transaksi step-by-step dari pemilihan paket, onboarding merchant, checkout, hingga halaman pembayaran Midtrans.

Website yang sudah diperbarui dapat dicek melalui:
[URL Vercel / URL Production Midsite]

Mohon bantuannya untuk proses review ulang aktivasi payment gateway Midtrans.

Terima kasih.

Hormat kami,  
[Nama Anda]  
Midsite  
[Nomor Telepon]  
[Email]

## Catatan Teknis Internal

- Untuk review Midtrans, gunakan domain production, bukan `localhost`.
- Jika domain production belum aktif, sampaikan bahwa screenshot sementara berasal dari staging dan URL production akan menyusul. Namun peluang approval biasanya lebih baik jika domain production sudah aktif.
- Untuk flow subscription tenant ke Midsite, jangan gunakan payment stub saat mengambil screenshot untuk Midtrans. Screenshot harus menampilkan halaman/popup Midtrans Snap.
- Untuk flow toko customer tenant, gunakan manual payment/COD/QRIS tenant dan jelaskan bahwa ini bukan transaksi Midtrans Merchant Midsite pada v1.
