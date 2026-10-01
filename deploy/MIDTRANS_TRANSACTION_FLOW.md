# Dokumen Flow Transaksi Subscription Midsite

Tanggal dokumen: 30 Juni 2026  
Website review: `[ISI URL VERCEL / DOMAIN PRODUCTION]`  
Nama bisnis: Midsite  
Jenis transaksi Midtrans: Pembelian paket subscription SaaS Midsite oleh merchant/tenant.

## Ringkasan

Midsite adalah platform SaaS untuk membantu merchant membuat storefront online dan mengelola operasional toko seperti produk, pesanan, pelanggan, voucher, chat, analitik, dan langganan.

Pada tahap aktivasi ini, Midtrans digunakan untuk pembayaran subscription antara merchant/tenant dengan Midsite. Transaksi terjadi ketika merchant memilih paket berbayar atau melakukan upgrade paket.

## Paket Subscription Midsite

| Paket | Harga | Keterangan |
| --- | ---: | --- |
| Starter | Gratis | Paket awal untuk mencoba Midsite |
| Pro | Rp 99.000/bulan | Paket berbayar untuk merchant aktif |
| Business | Rp 299.000/bulan | Paket berbayar untuk merchant dengan kebutuhan lebih lengkap |

## Flow Transaksi Subscription Midsite via Midtrans

### 1. Merchant membuka landing page Midsite

Merchant membuka website Midsite melalui URL:

`[ISI URL VERCEL / DOMAIN PRODUCTION]`

Pada halaman ini merchant dapat melihat informasi produk, fitur, dan daftar paket subscription.

Screenshot yang dilampirkan:

- Landing page Midsite.
- Section harga paket Starter, Pro, dan Business.

Tempat screenshot:

`[TEMPEL SCREENSHOT LANDING PAGE DI SINI]`

### 2. Merchant memilih paket berbayar

Merchant memilih paket berbayar, misalnya:

- Pro — Rp 99.000/bulan
- Business — Rp 299.000/bulan

Setelah merchant klik tombol pilih paket, sistem mengarahkan merchant ke halaman login/register.

Screenshot yang dilampirkan:

- Section pricing.
- Tombol pilih paket Pro atau Business.
- Halaman login/register setelah memilih paket.

Tempat screenshot:

`[TEMPEL SCREENSHOT PILIH PAKET DI SINI]`

### 3. Merchant melakukan register atau login

Merchant membuat akun atau login ke akun Midsite.

Contoh data merchant:

- Nama merchant: Merchant Test Midsite
- Email: `[ISI EMAIL TEST]`
- Nomor telepon: `[ISI NOMOR TELEPON]`

Screenshot yang dilampirkan:

- Form register/login.
- Halaman setelah login berhasil.

Tempat screenshot:

`[TEMPEL SCREENSHOT REGISTER/LOGIN DI SINI]`

### 4. Merchant mengisi onboarding toko

Setelah akun dibuat, merchant melengkapi data toko.

Data onboarding:

- Nama toko.
- Subdomain toko.
- Nama pemilik tenant.
- Nomor telepon pemilik tenant.
- Template storefront.
- Paket subscription yang dipilih.

Screenshot yang dilampirkan:

- Form onboarding toko.
- Pilihan template.
- Pilihan paket subscription.

Tempat screenshot:

`[TEMPEL SCREENSHOT ONBOARDING DI SINI]`

### 5. Merchant masuk ke halaman billing/langganan

Merchant melihat ringkasan paket yang akan dibeli atau di-upgrade.

Informasi tagihan:

- Nama paket.
- Harga paket.
- Periode subscription.
- Total pembayaran.
- Tombol bayar/upgrade.

Screenshot yang dilampirkan:

- Halaman billing/langganan.
- Ringkasan paket dan nominal pembayaran.

Tempat screenshot:

`[TEMPEL SCREENSHOT BILLING DI SINI]`

### 6. Merchant klik bayar dan diarahkan ke Midtrans

Setelah merchant klik tombol bayar, sistem membuat transaksi pembayaran dan menampilkan halaman/popup Midtrans Snap.

Informasi yang tampil di Midtrans:

- Nama transaksi subscription Midsite.
- Nominal pembayaran.
- Metode pembayaran yang tersedia.

Screenshot yang dilampirkan:

- Popup/halaman Midtrans Snap.
- Nominal pembayaran.
- Pilihan metode pembayaran Midtrans.

Tempat screenshot:

`[TEMPEL SCREENSHOT MIDTRANS SNAP DI SINI]`

### 7. Merchant memilih metode pembayaran

Merchant memilih salah satu metode pembayaran yang tersedia di Midtrans.

Contoh metode pembayaran:

- Virtual Account.
- QRIS.
- E-wallet.
- Metode lain yang aktif pada akun Midtrans.

Screenshot yang dilampirkan:

- Pilihan metode pembayaran.
- Instruksi pembayaran dari Midtrans.

Tempat screenshot:

`[TEMPEL SCREENSHOT METODE PEMBAYARAN DI SINI]`

### 8. Status pembayaran diproses

Setelah pembayaran dibuat, status transaksi akan mengikuti status dari Midtrans.

Kemungkinan status:

- Pending: merchant belum menyelesaikan pembayaran.
- Settlement/success: pembayaran berhasil.
- Expire/cancel: pembayaran tidak diselesaikan atau dibatalkan.

Screenshot yang dilampirkan:

- Status pembayaran pending/success dari Midtrans.
- Halaman status pembayaran di Midsite jika tersedia.

Tempat screenshot:

`[TEMPEL SCREENSHOT STATUS PEMBAYARAN DI SINI]`

### 9. Subscription merchant aktif

Setelah pembayaran berhasil, sistem mengaktifkan paket subscription merchant sesuai paket yang dibeli.

Informasi yang ditampilkan di dashboard:

- Paket aktif.
- Status subscription aktif.
- Periode subscription.
- Riwayat pembayaran/tagihan.

Screenshot yang dilampirkan:

- Dashboard merchant.
- Halaman langganan yang menunjukkan paket aktif.
- Riwayat pembayaran/invoice jika tersedia.

Tempat screenshot:

`[TEMPEL SCREENSHOT SUBSCRIPTION AKTIF DI SINI]`

## Scope Penggunaan Midtrans

Midtrans digunakan untuk:

- Pembelian paket subscription Midsite oleh merchant/tenant.
- Upgrade paket merchant/tenant.
- Pencatatan status pembayaran subscription.

Midtrans tidak digunakan untuk:

- Pembayaran customer akhir di storefront tenant.
- Split settlement ke masing-masing tenant.
- Wallet/saldo tenant.
- Payout tenant.

## Kontak

Nama: `[ISI NAMA ANDA]`  
Email: `[ISI EMAIL ANDA]`  
Nomor telepon: `[ISI NOMOR TELEPON ANDA]`  
Website: `[ISI URL VERCEL / DOMAIN PRODUCTION]`
