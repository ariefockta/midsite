# Requirements Document

## Introduction

Dokumen ini mendefinisikan kebutuhan untuk **SaaS Website Builder Ecommerce** — platform multi-tenant berbasis web yang memungkinkan merchant (UMKM dan brand kecil-menengah di Indonesia) membuat, mengelola, dan menjalankan toko online mandiri tanpa keahlian teknis. Setiap merchant adalah satu tenant terpisah dengan storefront, katalog produk, pesanan, pelanggan, dan domain sendiri.

Lingkup MVP:

- **Builder**: Template-based dengan kustomisasi terbatas (logo, warna, font, konten teks/gambar) dari 5–10 template siap pakai.
- **Ecommerce inti**: Katalog & varian produk, manajemen stok, keranjang & checkout, voucher, manajemen pesanan, akun pelanggan storefront, multi-bahasa storefront (ID/EN), SEO basic, email transaksional.
- **Pembayaran**: Midtrans Snap dengan multi-channel (VA bank, e-wallet GoPay/OVO/DANA/ShopeePay, kartu kredit, QRIS, gerai retail).
- **Pengiriman**: Integrasi kurir Indonesia via agregator (Biteship/RajaOngkir) untuk JNE, J&T, SiCepat, dan kurir lain.
- **Domain**: Subdomain platform (`{merchant}.platform.com`) dan custom domain (`namamerchant.com`).
- **Billing platform**: Freemium permanen + paket berbayar (Basic/Pro/Business) dengan billing recurring via Midtrans.
- **Arsitektur**: Multi-tenant shared database, shared schema dengan kolom `tenant_id` pada setiap tabel domain.

Dokumen ini berfokus pada *what* (perilaku yang diharapkan), bukan *how* (implementasi teknis akan didetailkan pada fase Design).

## Glossary

- **Platform**: Aplikasi SaaS website builder ecommerce secara keseluruhan.
- **Tenant**: Satu unit isolasi data yang merepresentasikan satu merchant. Diidentifikasi dengan `tenant_id`.
- **Merchant**: Pengguna bisnis yang mendaftar ke Platform untuk membuat dan menjalankan toko online. Pemilik akun tenant.
- **Staff**: Pengguna tambahan yang diundang oleh Merchant ke dalam tenant dengan peran tertentu (Owner, Admin, Staff).
- **Storefront**: Website toko publik milik tenant yang dapat diakses pelanggan akhir melalui subdomain Platform atau custom domain.
- **Customer**: Pengguna akhir yang mengakses Storefront, melakukan registrasi/login, dan melakukan pembelian.
- **Subscription**: Paket berlangganan Platform yang dipilih Merchant (Free, Basic, Pro, Business).
- **Plan_Quota**: Batasan kuota fitur per Subscription (contoh: jumlah produk, staff, storage).
- **Template**: Desain storefront siap pakai yang dapat dipilih Merchant.
- **Theme_Settings**: Konfigurasi kustomisasi Template per tenant (logo, warna, font, teks, gambar).
- **Product**: Item yang dijual di Storefront, dapat memiliki beberapa Variant.
- **Variant**: Variasi spesifik dari Product (kombinasi atribut seperti ukuran/warna) dengan SKU, harga, dan stok sendiri.
- **Inventory**: Catatan stok untuk setiap Variant pada satu lokasi tenant.
- **Cart**: Keranjang belanja milik Customer atau pengunjung anonim pada satu Storefront.
- **Order**: Pesanan yang dibuat dari Cart setelah checkout, terikat ke satu tenant dan satu Customer.
- **Order_Status**: Status fulfillment Order: `pending_payment`, `paid`, `packed`, `shipped`, `delivered`, `cancelled`, `refunded`.
- **Payment**: Transaksi pembayaran terhadap satu Order, diproses melalui Midtrans Snap.
- **Payment_Status**: Status transaksi: `pending`, `settlement`, `expire`, `cancel`, `deny`, `failure`, `refund`.
- **Shipping_Provider**: Agregator kurir (Biteship atau RajaOngkir) yang digunakan Platform untuk hitung ongkir dan pembuatan resi.
- **Shipping_Rate**: Tarif pengiriman yang dihitung berdasarkan asal, tujuan, berat, dan kurir.
- **Voucher**: Kode diskon yang dapat diterapkan ke Cart, dimiliki oleh satu tenant.
- **Custom_Domain**: Domain milik Merchant (mis. `namamerchant.com`) yang dipetakan ke Storefront tenant.
- **Webhook**: Notifikasi server-to-server dari Midtrans atau Shipping_Provider ke Platform.
- **Idempotency_Key**: Kunci unik yang memastikan operasi yang sama tidak diproses lebih dari sekali.
- **Audit_Log**: Catatan kronologis aksi penting yang dilakukan Merchant atau Staff dalam tenant.

## Requirements

### Requirement 1: Pendaftaran dan Onboarding Merchant

**User Story:** Sebagai calon Merchant, saya ingin mendaftar akun dan membuat toko awal dengan cepat, sehingga saya dapat mulai berjualan tanpa proses teknis yang rumit.

#### Acceptance Criteria

1. WHEN seorang calon Merchant mengirimkan formulir pendaftaran dengan email, kata sandi, nama toko, dan subdomain pilihan, THE Platform SHALL membuat satu tenant baru, satu akun Owner, dan satu Storefront dengan paket Free aktif.
2. WHEN calon Merchant memasukkan subdomain yang sudah dipakai tenant lain, THE Platform SHALL menolak pendaftaran dan menampilkan pesan bahwa subdomain tidak tersedia.
3. THE Platform SHALL memvalidasi format subdomain agar hanya berisi huruf kecil, angka, dan tanda hubung dengan panjang 3 sampai 30 karakter.
4. WHEN registrasi berhasil, THE Platform SHALL mengirim email verifikasi ke alamat email Merchant dalam waktu 60 detik.
5. WHILE email Merchant belum terverifikasi, THE Platform SHALL membatasi akses Merchant hanya ke halaman verifikasi dan pengaturan akun.
6. THE Platform SHALL menyimpan kata sandi Merchant menggunakan algoritma hash satu arah yang resisten terhadap brute force.
7. IF lima percobaan login gagal terjadi dalam 10 menit untuk satu akun Merchant, THEN THE Platform SHALL mengunci akun selama 15 menit dan mengirim email pemberitahuan.

### Requirement 2: Manajemen Tenant dan Isolasi Data Multi-Tenant

**User Story:** Sebagai Merchant, saya ingin yakin bahwa data toko saya (produk, pesanan, pelanggan) tidak dapat diakses oleh tenant lain, sehingga bisnis saya aman.

#### Acceptance Criteria

1. THE Platform SHALL menandai setiap baris data domain (Product, Variant, Inventory, Order, Customer, Voucher, Theme_Settings, Audit_Log) dengan satu `tenant_id` yang tidak dapat diubah setelah dibuat.
2. WHEN sebuah permintaan API dilakukan oleh pengguna terautentikasi, THE Platform SHALL menyaring seluruh kueri data domain berdasarkan `tenant_id` yang terikat pada sesi pengguna tersebut.
3. IF sebuah permintaan API mencoba mengakses sumber daya dengan `tenant_id` yang berbeda dari `tenant_id` sesi, THEN THE Platform SHALL menolak permintaan dengan respons otorisasi gagal dan mencatat upaya tersebut ke Audit_Log.
4. THE Platform SHALL menjamin bahwa identitas (id) primer setiap entitas domain bersifat unik secara global dan tidak dapat ditebak secara sekuensial.
5. WHEN seorang Merchant menghapus tenant, THE Platform SHALL menjadwalkan penghapusan permanen seluruh data domain tenant tersebut paling lambat 30 hari setelah permintaan, dan SHALL menyembunyikan data dari semua endpoint pembacaan segera setelah permintaan diterima.
6. THE Platform SHALL mencatat setiap operasi tulis sensitif (perubahan harga, perubahan stok, perubahan status pesanan, perubahan paket) ke Audit_Log dengan `tenant_id`, identitas aktor, waktu, dan ringkasan perubahan.

### Requirement 3: Manajemen Akun Staff dan Peran

**User Story:** Sebagai Merchant, saya ingin mengundang anggota tim dengan peran berbeda, sehingga staf dapat mengelola toko sesuai tanggung jawabnya.

#### Acceptance Criteria

1. THE Platform SHALL mendukung tiga peran dalam satu tenant: Owner, Admin, dan Staff.
2. WHEN seorang Owner atau Admin mengundang anggota baru dengan email dan peran, THE Platform SHALL mengirim tautan undangan yang berlaku selama 7 hari.
3. IF tautan undangan diakses setelah masa berlaku habis, THEN THE Platform SHALL menolak undangan dan mengarahkan pengguna untuk meminta undangan baru.
4. THE Platform SHALL mengizinkan tepat satu Owner per tenant pada satu waktu.
5. WHEN seorang Owner memindahkan kepemilikan ke Admin lain, THE Platform SHALL menurunkan peran Owner lama menjadi Admin dalam transaksi atomik yang sama.
6. WHERE peran Staff diberikan, THE Platform SHALL melarang akses ke pengaturan billing, pengaturan domain, dan manajemen anggota tim.
7. WHEN jumlah anggota tim mencapai batas Plan_Quota dari Subscription tenant, THE Platform SHALL menolak undangan baru sampai paket dinaikkan atau anggota dihapus.

### Requirement 4: Pemilihan Template dan Kustomisasi Storefront

**User Story:** Sebagai Merchant, saya ingin memilih dan mengubah tampilan toko (logo, warna, font, konten) tanpa coding, sehingga toko saya merefleksikan identitas brand.

#### Acceptance Criteria

1. THE Platform SHALL menyediakan minimal lima Template ecommerce yang dapat dipilih Merchant.
2. WHEN seorang Merchant memilih Template, THE Platform SHALL membuat Theme_Settings awal untuk tenant berdasarkan nilai default Template tersebut.
3. THE Platform SHALL mengizinkan Merchant mengubah logo, palet warna utama, font heading, font body, dan konten teks/gambar pada section yang ditentukan Template.
4. THE Platform SHALL menyediakan mode pratinjau (preview) yang menampilkan perubahan Theme_Settings tanpa memublikasikannya ke Storefront.
5. WHEN seorang Merchant menerbitkan perubahan Theme_Settings, THE Platform SHALL menampilkan versi terbaru kepada Customer di Storefront paling lambat 60 detik setelah penerbitan.
6. THE Platform SHALL membatasi ukuran setiap berkas gambar yang diunggah ke maksimum 5 MB dan total storage Theme_Settings sesuai Plan_Quota.
7. IF Merchant mengunggah berkas dengan ekstensi atau tipe MIME di luar daftar yang diizinkan (jpg, jpeg, png, webp, svg), THEN THE Platform SHALL menolak unggahan dengan pesan kesalahan yang jelas.
8. THE Platform SHALL menyimpan riwayat sampai 10 versi Theme_Settings terakhir per tenant dan SHALL mengizinkan Merchant mengembalikan ke versi sebelumnya.

### Requirement 5: Manajemen Katalog Produk dan Varian

**User Story:** Sebagai Merchant, saya ingin mengelola produk dengan beberapa varian (ukuran/warna) dan harga masing-masing, sehingga pelanggan dapat memilih varian yang tepat.

#### Acceptance Criteria

1. WHEN seorang Merchant membuat Product baru dengan judul, deskripsi, kategori, dan minimal satu Variant, THE Platform SHALL menyimpan Product dan Variant dengan `tenant_id` Merchant.
2. THE Platform SHALL mengharuskan setiap Variant memiliki SKU unik dalam lingkup satu tenant.
3. THE Platform SHALL mengizinkan Variant memiliki kombinasi sampai tiga atribut (contoh: ukuran, warna, material) dengan total kombinasi tidak melebihi 100 Variant per Product.
4. THE Platform SHALL mengharuskan harga Variant berupa bilangan bulat positif dalam Rupiah.
5. WHERE Product berstatus draft, THE Platform SHALL menyembunyikan Product dari Storefront publik.
6. WHEN seorang Merchant mempublikasikan Product, THE Platform SHALL menampilkan Product di Storefront paling lambat 60 detik setelah publikasi.
7. WHEN jumlah Product yang dipublikasikan mencapai batas Plan_Quota, THE Platform SHALL menolak permintaan publikasi Product baru sampai paket dinaikkan atau Product lain di-unpublish.
8. THE Platform SHALL mengizinkan Merchant mengunggah sampai 10 gambar per Product dengan urutan yang dapat diatur.

### Requirement 6: Manajemen Inventory (Stok)

**User Story:** Sebagai Merchant, saya ingin stok produk akurat dan tidak oversold, sehingga saya tidak menjual barang yang tidak ada.

#### Acceptance Criteria

1. THE Platform SHALL memelihara satu catatan Inventory per Variant per tenant dengan jumlah stok berupa bilangan bulat non-negatif.
2. WHEN seorang Customer melakukan checkout untuk satu Variant, THE Platform SHALL mengurangi stok Variant tersebut sebesar jumlah pembelian dalam transaksi atomik dengan pembuatan Order.
3. IF stok Variant kurang dari jumlah yang diminta saat checkout, THEN THE Platform SHALL menolak checkout dengan pesan stok tidak mencukupi dan SHALL tidak membuat Order.
4. WHEN sebuah Order beralih ke status `cancelled` sebelum status `shipped`, THE Platform SHALL mengembalikan jumlah stok yang sebelumnya dikurangi ke catatan Inventory dalam transaksi atomik dengan perubahan status.
5. WHEN seorang Merchant melakukan penyesuaian stok manual, THE Platform SHALL mencatat perubahan ke Audit_Log dengan nilai sebelum, nilai sesudah, dan alasan penyesuaian.
6. WHERE fitur "lanjut jual saat stok habis" diaktifkan untuk satu Variant, THE Platform SHALL mengizinkan checkout meskipun stok mencapai nol dan SHALL menandai Variant tersebut sebagai backorder pada Order.
7. THE Platform SHALL mengirim notifikasi email ke Merchant ketika stok satu Variant turun di bawah ambang batas yang dikonfigurasi.

### Requirement 7: Multi-Bahasa Storefront (ID/EN)

**User Story:** Sebagai Merchant, saya ingin storefront tersedia dalam Bahasa Indonesia dan Inggris, sehingga saya dapat menjangkau pelanggan internasional.

#### Acceptance Criteria

1. THE Platform SHALL mendukung dua bahasa storefront pada MVP: Bahasa Indonesia (id) dan Bahasa Inggris (en).
2. THE Platform SHALL mengizinkan Merchant menetapkan satu bahasa default per tenant.
3. THE Platform SHALL mengizinkan Merchant memasukkan terjemahan untuk judul Product, deskripsi Product, nama kategori, dan konten teks Theme_Settings dalam setiap bahasa yang diaktifkan.
4. WHEN seorang Customer mengganti bahasa di Storefront, THE Platform SHALL menampilkan konten yang sesuai untuk bahasa tersebut dan SHALL menggunakan konten bahasa default sebagai fallback ketika terjemahan tidak tersedia.
5. THE Platform SHALL menambahkan tautan `<link rel="alternate" hreflang="...">` di setiap halaman Storefront untuk setiap bahasa yang diaktifkan.

### Requirement 8: Keranjang Belanja (Cart)

**User Story:** Sebagai Customer, saya ingin menambahkan produk ke keranjang dan mempertahankan keranjang antar sesi, sehingga saya dapat menyelesaikan pembelian kapan saja.

#### Acceptance Criteria

1. WHEN seorang pengunjung anonim atau Customer terautentikasi menambahkan satu Variant ke Cart, THE Platform SHALL membuat atau memperbarui Cart untuk sesi tersebut dalam lingkup satu tenant.
2. THE Platform SHALL mengaitkan Cart pengunjung anonim dengan akun Customer ketika pengunjung tersebut login atau registrasi, dan SHALL menggabungkan item yang sama berdasarkan SKU.
3. THE Platform SHALL menghitung subtotal Cart sebagai penjumlahan harga Variant dikalikan kuantitas untuk setiap item.
4. THE Platform SHALL memvalidasi bahwa setiap Variant dalam Cart masih dipublikasikan dan stoknya tersedia sebelum melanjutkan ke checkout.
5. IF satu Variant dalam Cart sudah tidak dipublikasikan atau stoknya nol saat akses Cart, THEN THE Platform SHALL menandai item tersebut sebagai tidak tersedia dan SHALL tidak menyertakannya dalam subtotal.
6. THE Platform SHALL menyimpan Cart pengunjung anonim minimal 14 hari sejak aktivitas terakhir.
7. THE Platform SHALL membatasi maksimum 50 baris item per Cart.

### Requirement 9: Voucher dan Diskon

**User Story:** Sebagai Merchant, saya ingin membuat kode voucher dengan aturan tertentu, sehingga saya dapat menjalankan promosi.

#### Acceptance Criteria

1. THE Platform SHALL mengizinkan Merchant membuat Voucher dengan kode unik dalam lingkup satu tenant, tipe diskon (persen atau nominal), nilai diskon, masa berlaku mulai/selesai, dan batas penggunaan total.
2. THE Platform SHALL mengizinkan Merchant menetapkan minimum nilai pembelian dan maksimum nilai diskon untuk Voucher tipe persen.
3. WHEN seorang Customer menerapkan kode Voucher di Cart, THE Platform SHALL memvalidasi keberadaan, masa berlaku, batas penggunaan, dan minimum pembelian sebelum menerapkan diskon.
4. IF Voucher sudah kadaluarsa, sudah mencapai batas penggunaan, atau Cart tidak memenuhi minimum pembelian, THEN THE Platform SHALL menolak penerapan Voucher dengan pesan alasan yang spesifik.
5. THE Platform SHALL menerapkan paling banyak satu Voucher per Cart pada MVP.
6. WHEN sebuah Order yang menggunakan Voucher beralih ke status `paid`, THE Platform SHALL menambah penghitung penggunaan Voucher sebesar satu dalam transaksi atomik dengan perubahan status.
7. WHEN sebuah Order yang menggunakan Voucher beralih ke status `cancelled` atau `refunded` sebelum penyelesaian, THE Platform SHALL mengurangi kembali penghitung penggunaan Voucher sebesar satu.

### Requirement 10: Perhitungan Ongkir dan Integrasi Kurir

**User Story:** Sebagai Customer, saya ingin melihat opsi kurir dan tarif ongkir berdasarkan alamat saya, sehingga saya dapat memilih metode pengiriman yang sesuai.

#### Acceptance Criteria

1. WHEN seorang Customer memasukkan alamat pengiriman lengkap (provinsi, kota/kabupaten, kecamatan, kode pos) di checkout, THE Platform SHALL meminta daftar Shipping_Rate dari Shipping_Provider berdasarkan alamat asal Merchant, alamat tujuan, dan total berat Cart.
2. THE Platform SHALL menampilkan Shipping_Rate dari minimal kurir JNE, J&T, dan SiCepat ketika Shipping_Provider mengembalikan rate untuk kurir tersebut.
3. IF Shipping_Provider mengembalikan kesalahan atau tidak ada rate yang tersedia untuk rute, THEN THE Platform SHALL menampilkan pesan kepada Customer dan SHALL mengizinkan Customer mengubah alamat atau menghubungi Merchant.
4. THE Platform SHALL menyimpan kurir yang dipilih, layanan, dan tarif yang disepakati pada Order saat checkout selesai, dan SHALL tidak mengubah nilai tersebut setelah Order dibuat.
5. WHEN sebuah Order beralih ke status `packed`, THE Platform SHALL meminta pembuatan resi dari Shipping_Provider untuk kurir yang dipilih.
6. WHEN nomor resi diterima dari Shipping_Provider, THE Platform SHALL menyimpan nomor resi pada Order dan SHALL mengirim email pemberitahuan ke Customer.
7. THE Platform SHALL menerima Webhook update status pengiriman dari Shipping_Provider dan SHALL memperbarui status Order sesuai pemetaan yang ditentukan.

### Requirement 11: Checkout dan Pembuatan Order

**User Story:** Sebagai Customer, saya ingin menyelesaikan pembelian dengan satu alur checkout yang ringkas, sehingga proses pembelian cepat.

#### Acceptance Criteria

1. WHEN seorang Customer mengirimkan permintaan checkout dengan Cart valid, alamat pengiriman, kurir terpilih, dan Voucher (opsional), THE Platform SHALL membuat satu Order dengan status `pending_payment`, mengurangi Inventory, dan mengikat Order ke `tenant_id` Storefront.
2. THE Platform SHALL menghitung total Order sebagai subtotal dikurangi diskon Voucher ditambah ongkir.
3. THE Platform SHALL menerima `Idempotency_Key` opsional pada permintaan checkout dan SHALL mengembalikan Order yang sama jika permintaan dengan kunci yang sama dikirim ulang dalam 24 jam.
4. WHEN Order berhasil dibuat, THE Platform SHALL menginisiasi transaksi Midtrans Snap dan SHALL mengembalikan token pembayaran kepada Customer.
5. IF pembuatan Order berhasil tetapi inisiasi Midtrans Snap gagal, THEN THE Platform SHALL membatalkan Order dan mengembalikan stok dalam transaksi atomik, dan SHALL menampilkan pesan kesalahan kepada Customer.
6. THE Platform SHALL menetapkan masa kadaluarsa pembayaran sebesar 24 jam sejak pembuatan Order.
7. WHEN masa kadaluarsa pembayaran tercapai dan Order masih berstatus `pending_payment`, THE Platform SHALL mengubah status Order menjadi `cancelled` dan SHALL mengembalikan stok yang sebelumnya dikurangi.

### Requirement 12: Pemrosesan Pembayaran via Midtrans

**User Story:** Sebagai Merchant, saya ingin pembayaran Customer diproses melalui beragam metode lokal Indonesia, sehingga konversi pembelian tinggi.

#### Acceptance Criteria

1. THE Platform SHALL menggunakan Midtrans Snap untuk inisiasi pembayaran dengan dukungan VA bank transfer, e-wallet (GoPay, OVO, DANA, ShopeePay), kartu kredit, QRIS, dan gerai retail.
2. THE Platform SHALL menerima Webhook notifikasi pembayaran dari Midtrans dan SHALL memverifikasi tanda tangan (signature key) sebelum memproses payload.
3. IF tanda tangan Webhook tidak valid, THEN THE Platform SHALL menolak pemrosesan dan SHALL mencatat upaya tersebut ke Audit_Log.
4. WHEN sebuah Webhook valid diterima dengan `Idempotency_Key` yang sudah pernah diproses sukses, THE Platform SHALL mengembalikan respons sukses tanpa memproses ulang Order (idempotency).
5. WHEN status Midtrans menjadi `settlement` atau `capture` untuk satu Order, THE Platform SHALL mengubah status Order ke `paid` dan SHALL mengirim email konfirmasi ke Customer dan notifikasi ke Merchant.
6. WHEN status Midtrans menjadi `expire`, `cancel`, `deny`, atau `failure` untuk satu Order yang masih berstatus `pending_payment`, THE Platform SHALL mengubah status Order ke `cancelled` dan SHALL mengembalikan stok dalam transaksi atomik.
7. THE Platform SHALL menyimpan riwayat seluruh transisi Payment_Status untuk setiap Order beserta payload Webhook mentah untuk keperluan audit.
8. THE Platform SHALL memproses kembalian dana (refund) yang diinisiasi Merchant melalui API Midtrans dan SHALL mengubah status Order ke `refunded` setelah Midtrans mengonfirmasi refund.

### Requirement 13: Manajemen Pesanan dan Fulfillment

**User Story:** Sebagai Merchant, saya ingin mengelola pesanan dari pembayaran sampai pengiriman, sehingga saya dapat memenuhi orderan dengan teratur.

#### Acceptance Criteria

1. THE Platform SHALL mendefinisikan Order_Status dengan transisi yang diizinkan: `pending_payment` → `paid` → `packed` → `shipped` → `delivered`, dengan `cancelled` sebagai status akhir yang dapat dicapai dari `pending_payment` atau `paid`, dan `refunded` sebagai status akhir yang hanya dapat dicapai dari `paid`, `packed`, `shipped`, atau `delivered`.
2. IF seorang Merchant mencoba transisi status yang tidak diizinkan, THEN THE Platform SHALL menolak permintaan dengan pesan kesalahan yang menjelaskan transisi yang valid.
3. WHEN seorang Merchant menandai Order sebagai `packed`, THE Platform SHALL mengizinkan input nomor resi manual atau memicu pembuatan resi otomatis melalui Shipping_Provider.
4. WHEN seorang Merchant menandai Order sebagai `shipped`, THE Platform SHALL mengirim email pemberitahuan resi kepada Customer.
5. THE Platform SHALL menyediakan halaman daftar Order dengan filter berdasarkan Order_Status, rentang tanggal, dan kata kunci pencarian, dan SHALL hanya menampilkan Order milik tenant yang sedang aktif.
6. THE Platform SHALL mengekspor daftar Order ke berkas CSV yang hanya berisi Order milik tenant yang meminta ekspor.

### Requirement 14: Akun Customer di Storefront

**User Story:** Sebagai Customer, saya ingin memiliki akun di toko Merchant agar dapat melihat riwayat pesanan dan menyimpan alamat.

#### Acceptance Criteria

1. THE Platform SHALL mengizinkan Customer registrasi di Storefront dengan email dan kata sandi, dalam lingkup satu tenant.
2. THE Platform SHALL memperlakukan akun Customer dengan email yang sama di tenant berbeda sebagai akun terpisah.
3. WHEN seorang Customer melakukan login di satu Storefront, THE Platform SHALL membuat sesi yang hanya berlaku untuk tenant Storefront tersebut.
4. THE Platform SHALL menampilkan riwayat Order milik Customer yang sedang login di Storefront yang sesuai, dan SHALL tidak menampilkan Order dari tenant lain.
5. THE Platform SHALL mengizinkan Customer menyimpan beberapa alamat pengiriman dengan satu alamat utama.
6. WHEN seorang Customer meminta reset kata sandi, THE Platform SHALL mengirim tautan reset yang berlaku selama 1 jam.

### Requirement 15: Custom Domain

**User Story:** Sebagai Merchant, saya ingin menggunakan domain saya sendiri (mis. `namamerchant.com`) untuk Storefront, sehingga brand saya lebih kuat.

#### Acceptance Criteria

1. WHERE paket Subscription Merchant mengizinkan custom domain, THE Platform SHALL mengizinkan Merchant menambahkan satu atau lebih Custom_Domain ke tenant.
2. WHEN seorang Merchant menambahkan Custom_Domain, THE Platform SHALL menampilkan instruksi konfigurasi DNS (CNAME/A record) yang harus dilakukan Merchant.
3. THE Platform SHALL memverifikasi konfigurasi DNS Custom_Domain secara otomatis dan SHALL menandai Custom_Domain sebagai aktif setelah verifikasi berhasil.
4. WHEN Custom_Domain berhasil aktif, THE Platform SHALL menerbitkan dan memasang sertifikat TLS untuk domain tersebut paling lambat 24 jam dan SHALL memperbarui sertifikat sebelum kadaluarsa.
5. IF Custom_Domain tidak terverifikasi dalam 7 hari sejak ditambahkan, THEN THE Platform SHALL menandai Custom_Domain sebagai gagal verifikasi dan SHALL memberitahukan Merchant melalui email.
6. THE Platform SHALL melarang dua tenant berbeda menambahkan Custom_Domain yang sama.
7. WHEN seorang Customer mengakses Custom_Domain aktif, THE Platform SHALL menyajikan Storefront dari tenant pemilik domain tersebut.

### Requirement 16: SEO Storefront

**User Story:** Sebagai Merchant, saya ingin storefront mudah ditemukan di mesin pencari, sehingga toko saya mendapat traffic organik.

#### Acceptance Criteria

1. THE Platform SHALL menghasilkan tag meta `title` dan `description` di setiap halaman Storefront berdasarkan konfigurasi Merchant atau nilai default.
2. THE Platform SHALL menghasilkan berkas `sitemap.xml` per tenant yang berisi URL halaman publik, Product, dan kategori, dan SHALL memperbaruinya paling lambat 60 menit setelah perubahan publikasi.
3. THE Platform SHALL menyediakan berkas `robots.txt` per Storefront dengan aturan default yang dapat diubah Merchant.
4. THE Platform SHALL menambahkan tag Open Graph (`og:title`, `og:description`, `og:image`) di setiap halaman Product.
5. THE Platform SHALL menggunakan slug URL yang ramah SEO untuk Product dan kategori (huruf kecil, tanda hubung sebagai pemisah).

### Requirement 17: Email Transaksional

**User Story:** Sebagai Customer dan Merchant, saya ingin menerima email otomatis untuk peristiwa penting, sehingga saya selalu mendapat informasi terbaru.

#### Acceptance Criteria

1. WHEN sebuah Order beralih ke status `paid`, THE Platform SHALL mengirim email konfirmasi pembayaran ke Customer dengan rincian Order dan email notifikasi ke Merchant.
2. WHEN sebuah Order beralih ke status `shipped`, THE Platform SHALL mengirim email yang berisi nomor resi dan tautan lacak kepada Customer.
3. WHEN sebuah Order beralih ke status `cancelled` atau `refunded`, THE Platform SHALL mengirim email pemberitahuan kepada Customer.
4. THE Platform SHALL menggunakan domain pengirim Platform sebagai default dan WHERE paket Subscription mengizinkan, THE Platform SHALL mengizinkan Merchant mengonfigurasi domain pengirim kustom dengan verifikasi SPF/DKIM.
5. IF pengiriman email gagal, THEN THE Platform SHALL mencoba ulang minimal tiga kali dengan jeda eksponensial dan SHALL mencatat kegagalan permanen ke Audit_Log.
6. THE Platform SHALL mengizinkan Merchant melihat riwayat email transaksional yang dikirim untuk setiap Order.

### Requirement 18: Dashboard Analytics

**User Story:** Sebagai Merchant, saya ingin melihat performa toko dengan ringkas, sehingga saya dapat membuat keputusan bisnis.

#### Acceptance Criteria

1. THE Platform SHALL menampilkan metrik harian per tenant: jumlah Order, nilai penjualan kotor, jumlah pengunjung Storefront, dan tingkat konversi.
2. THE Platform SHALL menampilkan daftar lima Product terlaris dalam rentang waktu yang dipilih Merchant.
3. THE Platform SHALL mengizinkan Merchant memilih rentang waktu hingga 365 hari ke belakang.
4. THE Platform SHALL hanya menampilkan data milik tenant yang sedang aktif dan SHALL tidak mencampurkan metrik lintas tenant.
5. THE Platform SHALL memperbarui metrik analytics paling lambat 15 menit setelah peristiwa terjadi.

### Requirement 19: Subscription Platform dan Plan_Quota

**User Story:** Sebagai Platform, saya ingin merchant dibatasi sesuai paket yang dipilih, sehingga monetisasi adil dan upgrade terdorong.

#### Acceptance Criteria

1. THE Platform SHALL mendefinisikan empat paket Subscription: Free, Basic, Pro, Business.
2. THE Platform SHALL menetapkan Plan_Quota berbeda per paket untuk minimal: jumlah Product yang dipublikasikan, jumlah Staff, jumlah Custom_Domain, total storage media, jumlah email transaksional per bulan, dan ketersediaan analytics lanjutan.
3. WHEN tenant mendaftar baru, THE Platform SHALL menetapkan paket Free secara default.
4. WHERE paket Free aktif, THE Platform SHALL menampilkan branding Platform di footer Storefront.
5. WHEN seorang Merchant menaikkan paket dari Free ke berbayar, THE Platform SHALL memulai siklus billing baru segera dan SHALL mencabut branding Platform dari Storefront.
6. WHEN seorang Merchant menurunkan paket dan penggunaan saat ini melebihi Plan_Quota paket baru, THE Platform SHALL menerima penurunan tetapi SHALL menonaktifkan fitur yang melebihi kuota dengan pesan yang jelas dan tidak menghapus data Merchant.
7. THE Platform SHALL menampilkan penggunaan vs Plan_Quota di dashboard Merchant.

### Requirement 20: Billing Recurring untuk Subscription

**User Story:** Sebagai Platform, saya ingin menagih merchant secara berulang, sehingga pendapatan SaaS dapat diandalkan.

#### Acceptance Criteria

1. WHEN seorang Merchant mendaftar paket berbayar, THE Platform SHALL membuat siklus billing bulanan yang dimulai pada tanggal pendaftaran paket.
2. THE Platform SHALL menagih biaya Subscription menggunakan Midtrans Recurring/Subscription dan SHALL menyimpan token kartu/akun pembayaran sesuai standar Midtrans.
3. WHEN tagihan berhasil, THE Platform SHALL memperpanjang masa aktif paket sampai siklus berikutnya dan SHALL mengirim email tanda terima ke Merchant.
4. IF tagihan gagal, THEN THE Platform SHALL mencoba ulang sesuai kebijakan retry Midtrans dan SHALL memberitahu Merchant melalui email setiap kali kegagalan terjadi.
5. IF tagihan masih gagal setelah seluruh percobaan retry selesai, THEN THE Platform SHALL menurunkan paket Merchant ke Free dan SHALL memberitahu Merchant.
6. WHEN seorang Merchant membatalkan paket berbayar, THE Platform SHALL mempertahankan akses sampai akhir periode billing yang sudah dibayar dan SHALL menurunkan ke Free setelahnya.
7. THE Platform SHALL menyediakan riwayat invoice yang dapat diunduh dalam format PDF untuk setiap Merchant.

### Requirement 21: Keamanan, Privasi, dan Kepatuhan

**User Story:** Sebagai Merchant dan Customer, saya ingin data saya aman dan privasi terjaga, sehingga saya percaya menggunakan Platform.

#### Acceptance Criteria

1. THE Platform SHALL menyajikan semua trafik web melalui HTTPS dan SHALL mengarahkan permintaan HTTP ke HTTPS.
2. THE Platform SHALL menyimpan data sensitif (kata sandi, token pembayaran, kunci API kurir) dalam bentuk hash atau terenkripsi pada penyimpanan.
3. THE Platform SHALL membatasi laju (rate limit) endpoint publik dan endpoint autentikasi untuk mencegah brute force dan abuse.
4. THE Platform SHALL menyediakan halaman Kebijakan Privasi dan Syarat Layanan Platform serta SHALL mengizinkan Merchant menambahkan Kebijakan Privasi storefront sendiri.
5. WHEN seorang Customer meminta penghapusan akun, THE Platform SHALL menghapus data identitas Customer dalam 30 hari dan SHALL mempertahankan Order historis dengan identitas teranonimkan untuk keperluan akuntansi.
6. THE Platform SHALL mencatat akses ke data sensitif (pengaturan billing, kunci API) ke Audit_Log dengan identitas aktor dan waktu.
7. THE Platform SHALL melakukan backup database harian dengan retensi minimal 14 hari dan SHALL menjamin pemulihan dapat diuji.

### Requirement 22: Properti Korektness untuk Sistem Multi-Tenant Ecommerce

**User Story:** Sebagai Platform, saya ingin perilaku sistem konsisten dan tahan terhadap kondisi balapan, ulang kirim, dan kegagalan parsial, sehingga integritas data dan kepercayaan terjaga.

#### Acceptance Criteria

1. **Tenant isolation invariant**: FOR ALL kueri data domain yang dilakukan oleh sesi pengguna dengan `tenant_id` T, THE Platform SHALL hanya mengembalikan baris yang memiliki `tenant_id = T`.
2. **Inventory non-negatif**: FOR ALL waktu, THE Platform SHALL menjaga jumlah stok setiap catatan Inventory bernilai bilangan bulat non-negatif, KECUALI Variant memiliki backorder yang diaktifkan.
3. **Konservasi stok pada pembatalan**: FOR ALL Order yang dibuat lalu beralih ke status `cancelled` sebelum `shipped`, THE Platform SHALL menjamin total stok Variant terkait sama dengan total stok sebelum pembuatan Order tersebut.
4. **Idempotency pembayaran**: FOR ALL Webhook Midtrans dengan transaction_id yang sudah pernah diproses sukses untuk satu Order, THE Platform SHALL menghasilkan state Order yang sama tanpa efek samping ganda (tidak ada pengurangan stok ulang, tidak ada pengiriman email ulang, tidak ada perubahan saldo Voucher ulang).
5. **Idempotency checkout**: FOR ALL permintaan checkout dengan `Idempotency_Key` yang sama dalam jendela 24 jam, THE Platform SHALL mengembalikan Order yang sama dan SHALL tidak membuat Order duplikat.
6. **Konsistensi total Order**: FOR ALL Order yang sudah dibuat, THE Platform SHALL menjamin `total = subtotal - voucher_discount + shipping_cost` di mana `voucher_discount >= 0`, `shipping_cost >= 0`, dan `total >= 0`.
7. **Round-trip serialisasi konfigurasi**: FOR ALL Theme_Settings dan template configuration yang valid, parsing setelah serialisasi setelah parsing SHALL menghasilkan objek yang ekuivalen (round-trip property).
8. **Konsistensi penghitung Voucher**: FOR ALL Voucher, jumlah penggunaan tercatat SHALL sama dengan jumlah Order yang menggunakan Voucher tersebut dan masih berstatus `paid`, `packed`, `shipped`, atau `delivered`.
9. **Determinisme transisi Order_Status**: FOR ALL transisi Order_Status, THE Platform SHALL hanya mengizinkan transisi yang didefinisikan pada Requirement 13.1, dan transisi yang tidak diizinkan SHALL meninggalkan state Order tidak berubah.
10. **Idempotency Webhook pengiriman**: FOR ALL Webhook Shipping_Provider dengan event yang sama untuk satu Order, THE Platform SHALL menghasilkan state Order yang sama tanpa efek samping ganda.
