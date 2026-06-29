# Midsite Go-Live Checklist

Update lanjutan **26 Juni 2026 pukul 09.08 WIB**: alur customer tanpa nomor telepon diperketat sebelum checkout, typecheck storefront lulus, dan unit test domain tetap lulus 40/40.

Rerun otomatis **26 Juni 2026 pukul 09.50 WIB**: Docker dev stack aktif, migration 001-037 lulus, typecheck semua workspace lulus, 40 unit test lulus, payment lifecycle lokal lulus, sesi superadmin/admin lulus, endpoint storefront/admin/superadmin HTTP 200. Production preflight masih gagal 27 error karena placeholder/credential production belum tersedia.

UAT lokal tambahan **26 Juni 2026 pukul 10.02 WIB**: customer register/login/logout, alamat, wishlist, voucher invalid, tracking invalid, Pesanan Saya, invoice, chat pelanggan, Live Support merchant-platform, close chat superadmin, dan guard payment stub production lulus melalui `npm run test:customer-surface:local`.

Cross-tenant security **26 Juni 2026 pukul 15.16 WIB**: route admin product dan order export dikunci ke tenant aktif; `npm run test:cross-tenant:local` lulus untuk patch product, tambah varian/gambar, export order, chat admin, dan invoice customer lintas tenant.

Return/refund lokal **26 Juni 2026 pukul 16.14 WIB**: stok dikembalikan otomatis saat order menjadi `cancelled`/`refunded` dengan flag idempotensi `metadata.inventory_restored_at`; `npm run test:return-refund:local`, typecheck, dan 40 unit test lulus.

Payment production guard **26 Juni 2026 pukul 16.59 WIB**: payment stub page/action, checkout, re-initiate payment, dan Midtrans webhook sudah fail-closed di production; webhook cancel juga restore inventory secara idempotent.

Order lifecycle/label lokal **26 Juni 2026 pukul 17.08 WIB**: admin order action memakai domain state machine untuk menolak transisi invalid; label pengiriman scoped ke tenant aktif dan memuat penerima, kurir, dan isi paket.

Superadmin no-bypass **26 Juni 2026 pukul 17.32 WIB**: link langsung dari superadmin ke admin tenant dihapus; guard `npm run test:superadmin-no-bypass:local`, typecheck, dan 40 unit test lulus.

Plan/quota guard **29 Juni 2026 pukul 09.41 WIB**: server action admin untuk produk, staff, voucher, template, dan custom domain dikunci ke session tenant aktif serta entitlement paket; guard `npm run test:plan-quota-guards:local`, typecheck, dan 40 unit test lulus.

Responsive guard **29 Juni 2026 pukul 09.56 WIB**: guard source untuk fixed navbar, bottom nav, safe-area, chat hidden pada login, image zoom, dan shell mobile admin/superadmin lulus. Smoke HTTP route UI lulus.

Rerun database health **29 Juni 2026 pukul 11.10 WIB**: Docker Desktop dan dev stack sudah ready, migration 001-037 lulus ulang, `/api/health` kembali HTTP 200 healthy dengan `db: ok`, route UI utama tetap HTTP 200, dan guard responsive/quota/superadmin/customer surface lulus.

Full local regression **29 Juni 2026 pukul 11.20 WIB**: payment lifecycle, cross-tenant security, return/refund inventory, production payment guard, order lifecycle/label, superadmin session, typecheck, dan 40 unit test lulus.

Midtrans activation prep **29 Juni 2026**: landing page `localhost:3003` dirapikan untuk review Midtrans; harga paket SaaS dibuat eksplisit, CTA paket Business dikonsistenkan, brand/testimoni dummy diganti, Refund Policy ditambahkan, dan dokumen re-submit aktivasi disiapkan.

Payment strategy v1 **29 Juni 2026**: Midtrans Merchant dipakai untuk billing subscription tenant ke Midsite. Transaksi customer tenant tidak memakai saldo/escrow Midsite pada v1; gunakan manual payment/COD/QRIS tenant terlebih dahulu. Per-tenant payment gateway masuk roadmap fase berikutnya.

Manual payment customer tenant **29 Juni 2026**: checkout storefront customer tenant tidak lagi membuat transaksi Midtrans; order dibuat sebagai manual payment, instruksi rekening/QRIS/COD tenant tampil di checkout dan detail order, serta admin tenant tetap dapat menandai order `paid` setelah verifikasi.

UAT manual payment flow **29 Juni 2026 pukul 14.55 WIB**: `npm run test:manual-payment-v1-flow:local` lulus. Checkout storefront render Transfer Bank/QRIS dan COD, detail order menampilkan instruksi manual tanpa tombol bayar online, admin settings/order terbuka, dan simulasi verifikasi admin mengubah order menjadi `paid`.

Local regression lanjutan **29 Juni 2026 pukul 15.20 WIB**: responsive guard, plan/quota guard, superadmin no-bypass, customer surface, cross-tenant security, return/refund, order lifecycle label, production payment guard, superadmin session, payment lifecycle tenant-platform, dan build semua workspace lulus. Production preflight masih gagal 27 error karena domain/credential production masih placeholder.

Go-live hanya boleh dilakukan jika seluruh item kategori **Blocker** sudah lulus dan bukti pengujiannya disimpan.

Status diverifikasi ulang pada **23 Juni 2026 pukul 15.35 WIB**, termasuk migration 001–037, build seluruh aplikasi, payment lifecycle, sesi admin/superadmin, dan kalkulasi ongkir.

- `[x]` sudah diverifikasi.
- `[ ]` belum diverifikasi atau membutuhkan infrastruktur/akun production.
- Bukti lokal: `deploy/LOCAL_UAT_REPORT_2026-06-23.md`.

## Ringkasan Status

| Area | Status |
|---|---|
| Build, test, typecheck, migration | Lulus lokal |
| Dependency security | Tidak ada high/critical; tersisa 2 advisory moderate PostCSS internal Next.js |
| RLS dan endpoint privat | Lulus lokal |
| Customer auth, alamat, wishlist, chat | Lulus lokal |
| Pembayaran dan langganan tenant-platform | Lulus simulasi lokal; production menunggu Midtrans |
| Payment customer tenant | Manual payment/COD/QRIS tenant v1 sudah tersedia lokal; per-tenant gateway masuk roadmap |
| Berat produk dan kalkulasi ongkir | Lulus lokal; Biteship production belum diverifikasi |
| Enforcement paket dan quota tenant | Lulus lokal untuk produk, staff, voucher, template, custom domain |
| Responsive/mobile guard | Lulus guard source; UAT perangkat nyata tetap belum dilakukan |
| Sesi admin dan superadmin | Lulus lokal |
| Backup database/storage dan restore drill | Lulus lokal |
| Domain, TLS, firewall | Menunggu hosting/domain |
| Midtrans production | Menunggu aktivasi production |
| Biteship | Menunggu API key valid |
| SMTP/Google OAuth production | Menunggu domain dan credential |
| Mobile/perangkat nyata | Belum diuji |

## 1. Blocker: Infrastructure dan Secrets

- [ ] Semua DNS aktif: root, `admin`, `superadmin`, dan wildcard tenant.
- [ ] Sertifikat TLS wildcard valid dan renewal dry-run berhasil.
- [ ] Cloudflare/proxy menggunakan mode TLS Full (Strict).
- [ ] Semua nilai `CHANGE_ME`, `yourdomain`, dan placeholder sudah diganti.
- [ ] Setiap secret berbeda dan minimal 32 karakter.
- [ ] `npm run preflight:production` lulus.
- [x] `docker compose ... config --quiet` lulus.
- [ ] Port PostgreSQL, PostgREST, Insforge, dan dashboard internal tidak dibuka ke internet.
- [ ] Firewall hanya membuka SSH terbatas, HTTP, dan HTTPS.

Catatan: preflight sudah bekerja dan pada verifikasi terakhir gagal dengan **27 error** karena `.env.production` masih berisi placeholder dan credential provider belum tersedia.

## 2. Blocker: Pembayaran

- [ ] Midtrans menggunakan production server key dan client key.
- [ ] Notification URL production sudah terdaftar.
- [x] Strategi payment v1 ditetapkan: Midtrans Merchant hanya untuk subscription tenant ke Midsite.
- [x] Transaksi customer tenant v1 tidak memakai saldo/escrow Midsite.
- [x] Manual payment/COD/QRIS tenant tersedia dan jelas di checkout customer tenant.
- [x] Copy checkout menjelaskan instruksi pembayaran manual dan rekening/QRIS tenant.
- [x] Status order manual payment dapat ditandai paid oleh tenant admin setelah verifikasi.
- [ ] Per-tenant payment gateway ditandai sebagai roadmap pasca go-live.
- [x] Landing page paket SaaS tidak lagi memakai harga singkatan/dummy untuk review Midtrans lokal.
- [x] Dokumen re-submit aktivasi Midtrans disiapkan di `deploy/MIDTRANS_ACTIVATION_RESPONSE.md`.
- [x] Signature webhook order dan billing invalid menghasilkan 401 pada UAT lokal.
- [x] Settlement order lokal mengubah status order menjadi `paid`.
- [x] Settlement billing lokal mengaktifkan paket target dan membuat invoice paid.
- [x] Webhook order dan billing yang sama dua kali tidak menggandakan event/invoice.
- [x] Ledger transaksi langganan tenant tercatat dan dapat dibaca superadmin.
- [ ] Transaksi nominal kecil berhasil dari checkout sampai status `paid`.
- [ ] Transaksi pending dapat dibayar ulang.
- [ ] Expired/cancelled mengubah status order dengan benar.
- [x] Refund dan pembatalan mengembalikan inventory secara idempotent pada UAT lokal.
- [x] Payment stub menghasilkan 404/tidak tersedia di production berdasarkan guard kode lokal.
- [ ] Recurring charge dengan saved card token Midtrans berhasil.

Perintah verifikasi lokal:

- `npm run test:payments:local`
- `npm run test:superadmin:local`

## 3. Blocker: Data dan Tenant Isolation

- [x] Role anon tidak bisa membaca customer, alamat, OTP, order, order item, chat, webhook, audit, dan email log.
- [x] Policy tabel sensitif dibatasi ke `authenticated` sesuai tenant atau `project_admin`.
- [x] Tenant A tidak bisa membaca/mengubah produk draft tenant B melalui API admin yang diuji.
- [x] Tenant A tidak bisa membaca invoice/order export tenant B melalui API admin yang diuji.
- [x] Customer tidak bisa membuka order customer lain hanya dengan mengganti URL.
- [x] API alamat tanpa session menghasilkan 401.
- [x] API chat tanpa signed access menghasilkan 403.
- [x] Admin tenant A tidak bisa list/read chat tenant B melalui API admin.
- [x] Service key tidak disimpan pada variabel `NEXT_PUBLIC_*`.
- [x] Superadmin menolak session kosong, palsu, expired, dan username yang tidak sesuai.
- [x] Server action kontrol subscription memverifikasi session superadmin.
- [x] Cookie admin palsu ditolak oleh middleware.
- [x] Admin product proxy memverifikasi session tenant aktif sebelum add variant, add image, atau patch product.
- [x] Tidak ada link bypass dari superadmin ke admin tenant pada UI production.
- [x] Server action produk menolak tenant tidak aktif/tidak sesuai session dan menolak create jika quota produk paket sudah tercapai.
- [x] Server action staff menolak tenant tidak sesuai session dan menolak add staff jika quota paket sudah tercapai.
- [x] Server action voucher dikunci ke tenant aktif dan hanya aktif untuk paket yang punya fitur voucher.
- [x] Server action template/theme menolak template yang tidak termasuk entitlement paket aktif.
- [x] Server action custom domain menolak paket tanpa custom domain dan menolak jumlah domain melewati limit paket.

## 4. Blocker: Backup dan Recovery

- [ ] `BACKUP_PASSPHRASE` minimal 32 karakter.
- [ ] Bucket S3/R2 offsite berada pada akun/region terpisah.
- [ ] `scripts/backup.sh` berhasil mengunggah database dan storage terenkripsi.
- [ ] File checksum ikut terunggah.
- [ ] Lifecycle/retention bucket sudah dikonfigurasi.
- [x] Backup database lokal dapat dibuat dengan client PostgreSQL 15 yang kompatibel.
- [x] Volume Insforge Storage dapat diarsipkan dan dibaca kembali.
- [x] Restore penuh berhasil pada container PostgreSQL terisolasi.
- [x] Hasil restore terverifikasi: 29 tabel public, 3 tenant, dan 8 produk.
- [x] Sintaks `scripts/backup.sh` dan `scripts/verify-backup.sh` valid pada Bash Linux.
- [ ] Recovery Point Objective dan Recovery Time Objective dicatat.

Catatan: upload terenkripsi dan checksum ke S3/R2 belum dapat diuji karena bucket belum tersedia.

## 5. Blocker: Email dan Identitas

- [ ] SPF, DKIM, dan DMARC domain email valid.
- [ ] OTP registrasi/login terkirim dan kedaluwarsa sesuai aturan.
- [ ] Notifikasi pembayaran, order, pengiriman, dan pembatalan terkirim.
- [ ] Google OAuth redirect URL storefront dan admin production terdaftar.
- [x] Login Google tidak disediakan pada superadmin.
- [x] Akun tanpa nomor telepon diarahkan melengkapi profil sebelum checkout.

## 6. UAT Customer

- [x] Registrasi customer lokal berhasil.
- [x] Signed customer session berhasil.
- [x] Login password dan logout diuji melalui API lokal.
- [ ] Google login diuji.
- [x] Nomor telepon tersimpan saat registrasi.
- [x] Tambah dan list alamat berhasil.
- [ ] Pilih alamat utama dan hapus alamat diuji melalui UI.
- [x] Pencarian provinsi dan kota berhasil.
- [x] Input wilayah tidak valid tidak menghasilkan HTTP 500.
- [ ] Kecamatan, kelurahan, dan kode pos diuji lengkap melalui UI.
- [x] Wishlist dapat ditambah, dibaca, dan dihapus via API lokal.
- [x] Voucher tidak valid ditolak dengan benar.
- [x] Home, shop, detail produk, cart, checkout, auth, dan tracking merespons HTTP 200.
- [ ] Filter kategori dan pencarian diuji secara interaktif.
- [ ] Zoom gambar bekerja dengan mouse, touch, dan keyboard.
- [x] Order login tampil di Pesanan Saya pada UAT lokal.
- [x] Tracking order guest yang tidak valid tidak membocorkan data.
- [ ] Order guest valid dapat dilacak dengan identitas yang benar.
- [x] Invoice dapat diunduh pemilik order; tanpa session ditolak 401.
- [x] Status pengiriman dan retur/refund dapat dipantau pada halaman order/admin lokal.
- [x] Customer dapat membuat percakapan dan membaca pesan menggunakan signed chat access.
- [x] Chat customer hanya masuk ke chat pelanggan tenant; tidak muncul di Live Support superadmin pada UAT lokal.

## 7. UAT Merchant Admin

- [ ] Onboarding owner, telepon, template, dan paket sinkron.
- [x] Form alamat asal pengiriman/pickup tersedia di Pengaturan.
- [x] Kalkulasi ongkir membaca kode pos origin tenant.
- [x] Varian produk memiliki berat gram serta panjang, lebar, dan tinggi paket.
- [x] Form tambah/edit varian dapat menyimpan berat dan dimensi pengiriman.
- [x] Total berat dihitung dari `berat per unit × kuantitas` untuk seluruh isi keranjang.
- [x] API ongkir mengabaikan parameter berat dari browser dan menghitung ulang dari database.
- [x] Checkout memvalidasi ulang kurir, layanan, harga produk, dan ongkir di server.
- [x] Flat-rate fallback otomatis dinonaktifkan pada production kecuali diaktifkan secara eksplisit.
- [ ] Semua produk lama diperbarui dari default 1.000 gram dan dimensi 10 × 10 × 10 cm ke nilai sebenarnya.
- [ ] Tarif berat aktual dan berat volumetrik diverifikasi menggunakan API key Biteship valid.
- [ ] Simpan dan verifikasi alamat asal melalui UI admin.
- [ ] CRUD produk, variasi, stok, kategori, gambar, voucher, dan staff.
- [x] Order dapat diproses: paid, packed, shipped, delivered, cancelled berdasarkan state machine domain.
- [x] Resi/label dapat dibuat dan dicetak; label scoped ke tenant aktif pada UAT lokal.
- [x] Chat pelanggan terpisah dari Live Support Midsite pada UAT lokal.
- [x] Live Support dapat membuat thread baru dan menerima balasan superadmin pada UAT lokal.
- [ ] Billing upgrade/downgrade dan status subscription bekerja.
- [ ] Analitik dan export menggunakan data tenant yang benar.
- [ ] Quota paket menolak operasi di atas batas.

## 8. UAT Superadmin

- [ ] Detail merchant menampilkan owner, email, dan telepon.
- [ ] Detail customer tenant menampilkan alamat dan statistik order.
- [x] Settlement pembayaran tenant mengaktifkan paket dan membuat invoice.
- [ ] Kontrol manual subscription melalui UI: perubahan paket, suspend/reactivate, extend, dan audit log.
- [x] Halaman Langganan dapat dibuka dengan session valid dan membaca subscription melalui service role.
- [x] Ledger transaksi tenant ke platform tersedia pada halaman Langganan.
- [x] Session valid dapat membuka API chat; session tidak valid ditolak.
- [x] Live Support hanya menampilkan percakapan merchant-platform pada UAT lokal.
- [x] Chat dapat ditutup oleh superadmin dan status menjadi `closed`.
- [ ] Dashboard, analitik, system status, dan pencarian berfungsi.

## 9. Mobile dan Browser

- [ ] Android Chrome pada lebar 360 px dan 412 px.
- [ ] iPhone Safari pada lebar 375 px dan 430 px.
- [ ] Desktop Chrome, Edge, Firefox, dan Safari.
- [ ] Navbar atas/bawah tidak menutupi body.
- [ ] Tidak ada horizontal overflow.
- [ ] Keyboard mobile tidak menutupi input checkout/chat.
- [ ] Tap target minimal 44 x 44 px.
- [x] Guard source memastikan storefront fixed header, mobile bottom nav, safe-area body padding, auth tanpa chat widget, image zoom overlay, admin mobile bottom nav, dan superadmin mobile menu tetap tersedia.

## 10. Observability dan Operasional

- [x] Endpoint storefront `/api/health` merespons 200 dengan status app/database.
- [x] Healthcheck memakai `Cache-Control: no-store` dan menampilkan release ID.
- [ ] Uptime monitor eksternal untuk storefront, admin, dan superadmin.
- [ ] Alert dikirim ke minimal dua orang/kanal.
- [ ] Error tracking source map dan release tagging aktif.
- [ ] Log Nginx dan aplikasi memiliki retention serta tidak merekam secret.
- [ ] Disk, CPU, memory, database connection, dan certificate expiry dimonitor.
- [ ] Runbook insiden dan kontak escalation tersedia.
- [ ] Maintenance window dan prosedur rollback sudah diuji.

## 11. Legal dan Bisnis

- [ ] Terms of Service, Privacy Policy, Refund Policy, dan kontak support final.
- [ ] Kebijakan retensi dan penghapusan data customer/tenant final.
- [ ] Persetujuan penggunaan data dan cookie sesuai target pasar.
- [ ] Nama badan usaha, alamat, pajak, invoice, dan rekening settlement benar.

## 12. Fitur Prioritas Sebelum/Setelah Go-Live

- [x] Manual payment customer tenant: rekening/QRIS tenant, instruksi checkout, COD opsional, dan verifikasi paid oleh admin tenant.
- [ ] Upload bukti pembayaran manual oleh customer.
- [ ] Per-tenant payment gateway settings: tenant menyimpan Midtrans Server Key/Client Key miliknya sendiri dengan enkripsi secret.
- [ ] Webhook per-tenant payment gateway yang dapat resolve order dan tenant secara aman.
- [ ] Settlement/saldo tenant internal hanya fase lanjutan setelah kajian legal/compliance; bukan scope go-live v1.
- [ ] Workflow retur dan refund end-to-end, termasuk pengembalian stok.
- [ ] Notifikasi order, pembayaran, pengiriman, refund, stok menipis, dan subscription gagal.
- [ ] Reset password, ganti password, logout seluruh perangkat, serta 2FA owner/superadmin.
- [ ] Grace period, retry pembayaran, cancellation-at-period-end, dan histori perubahan subscription.
- [ ] Mutasi stok, penyesuaian stok dengan alasan, serta import/export produk dan stok.
- [ ] Rekonsiliasi order, pembayaran, refund, invoice, dan settlement payment gateway.
- [ ] Ekspor/hapus data customer dan tenant sesuai kebijakan retensi.
- [ ] Retry queue serta dead-letter queue untuk webhook dan job gagal.

## 13. Verifikasi Otomatis Lokal — Rerun 23 Juni 2026

- [x] Migration **001–037** berhasil diterapkan ulang secara idempotent.
- [x] Production Compose `config --quiet` lulus.
- [x] Build production admin, storefront, dan superadmin lulus.
- [x] Endpoint aktif setelah restart:
  - storefront health: HTTP 200;
  - storefront home: HTTP 200;
  - admin login: HTTP 200;
  - superadmin login: HTTP 200.

- [x] `npm test` — **40 test lulus**, termasuk perhitungan berat pengiriman.
- [x] Typecheck seluruh aplikasi lulus.
- [x] Vitest diperbarui dari 2.1.9 ke **4.1.9** untuk menutup advisory critical/high development tooling.
- [x] `npm audit`: **0 critical, 0 high**, tersisa 2 moderate dari PostCSS internal Next.js 15.5.18.
- [ ] Advisory PostCSS ditutup setelah Next.js menyediakan dependency internal yang telah diperbaiki; jangan gunakan `audit fix --force` yang menurunkan Next.js ke versi 9.
- [x] `npm run test:payments:local` lulus:
  - order berubah menjadi `paid`;
  - paket tenant berubah menjadi `pro/active`;
  - transaksi dan invoice tercatat;
  - webhook duplikat tidak membuat data ganda;
  - signature tidak valid ditolak;
  - data demo dikembalikan ke `starter/active` setelah pengujian.
- [x] `npm run test:superadmin:local` lulus:
  - sesi kosong, palsu, kedaluwarsa, dan username salah ditolak;
  - sesi valid dapat membuka halaman Langganan dan API support chat;
  - cookie admin palsu ditolak middleware.
- [x] Uji API ongkir lokal:
  - dua unit × 1.000 gram menghasilkan total 2.000 gram;
  - parameter URL `weight=1` diabaikan;
  - tarif berasal dari kalkulasi ulang server.

## 14. Verifikasi Lanjutan Lokal — 26 Juni 2026

- [x] Customer login yang belum punya nomor telepon diarahkan ke `/account/profile?complete=phone&next=/checkout` sebelum bisa checkout.
- [x] Halaman profil menampilkan instruksi melengkapi nomor telepon dan kembali ke checkout setelah profil disimpan.
- [x] Tombol hapus alamat customer tersedia di halaman Akun > Alamat dan server action membatasi penghapusan ke `tenant_id` serta `customer_id` session aktif.
- [x] `npm run typecheck --workspace=@midsite/storefront` lulus.
- [x] `npm test` lulus: **40 test**.

## 15. Rerun Otomatis Lokal — 26 Juni 2026, 09.50 WIB

- [x] Docker dev stack aktif: Postgres, PostgREST, Insforge, dan Mailhog berjalan.
- [x] Migration **001-037** lulus ulang secara idempotent.
- [x] `npm run typecheck` lulus untuk admin, storefront, domain, dan shared.
- [x] `npm test` lulus: **40 test**.
- [x] `npm audit --audit-level=moderate` tidak menemukan high/critical; masih tersisa 2 moderate PostCSS internal Next.js.
- [x] `npm run test:payments:local` lulus: order paid, billing tenant aktif, invoice tercatat, webhook duplikat aman, signature invalid ditolak.
- [x] `npm run test:superadmin:local` lulus: sesi kosong/palsu/expired/username salah ditolak, sesi valid membuka Langganan dan API chat, cookie admin palsu ditolak.
- [x] Endpoint aktif:
  - `http://demo.localhost:3000/api/health`: HTTP 200;
  - `http://demo.localhost:3000/`: HTTP 200;
  - `http://localhost:3001/login`: HTTP 200;
  - `http://localhost:3002/login`: HTTP 200.
- [ ] `npm run preflight:production` masih gagal dengan **27 error** karena `.env.production` masih memakai placeholder/credential production belum tersedia.

## 16. UAT Customer dan Live Support Lokal — 26 Juni 2026, 10.02 WIB

- [x] Ditambahkan script ulang otomatis: `npm run test:customer-surface:local`.
- [x] Registrasi customer password: HTTP 200.
- [x] Login customer password: HTTP 200.
- [x] Logout customer: HTTP 200 dan cookie session dihapus.
- [x] Tambah alamat customer: HTTP 201; list alamat membaca alamat yang sama.
- [x] Wishlist customer: tambah HTTP 200, list HTTP 200, hapus HTTP 200.
- [x] Voucher invalid ditolak tanpa error server.
- [x] Tracking order invalid mengembalikan HTTP 404 tanpa bocor data.
- [x] Pesanan Saya menampilkan order milik customer login.
- [x] Invoice order dapat diunduh pemilik order; akses tanpa session mengembalikan HTTP 401.
- [x] Chat pelanggan storefront dibuat dengan HTTP 201 dan hanya dapat dibaca dengan signed chat access.
- [x] Chat pelanggan tanpa signed access ditolak HTTP 403.
- [x] Live Support merchant-platform dibuat dari admin dengan HTTP 201.
- [x] Live Support muncul di superadmin, sedangkan chat pelanggan tenant tidak muncul di daftar Live Support superadmin.
- [x] Superadmin dapat membalas Live Support HTTP 200.
- [x] Superadmin dapat close Live Support; status database menjadi `closed`.
- [x] Guard kode payment stub production terverifikasi: action melempar error saat `NODE_ENV=production`.
- [x] Setelah UAT tambahan, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## 17. Cross-Tenant Security Lokal — 26 Juni 2026, 15.16 WIB

- [x] Ditambahkan script ulang otomatis: `npm run test:cross-tenant:local`.
- [x] Admin session tenant A tidak bisa patch product tenant B: HTTP 404 dan title product B tidak berubah.
- [x] Admin session tenant A tidak bisa add variant pada product tenant B: HTTP 403.
- [x] Admin session tenant A tidak bisa add image pada product tenant B: HTTP 403.
- [x] Admin session tenant A tidak bisa export order tenant B: HTTP 403.
- [x] Admin session tenant A tetap bisa export order tenant A: HTTP 200 dan CSV tidak memuat order tenant B.
- [x] Admin session tenant A tidak bisa list/read chat tenant B: HTTP 403.
- [x] Customer tenant B tidak bisa mengunduh invoice order tenant A: HTTP 404.
- [x] Setelah hardening cross-tenant, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## 18. Return/Refund dan Inventory Lokal — 26 Juni 2026, 16.14 WIB

- [x] Admin order helper memakai service auth header untuk fetch/update order dan order item.
- [x] Order transition ke `cancelled` atau `refunded` memanggil restore inventory.
- [x] Restore inventory memakai flag idempotensi `metadata.inventory_restored_at` agar stok tidak bertambah dobel.
- [x] Ditambahkan script ulang otomatis: `npm run test:return-refund:local`.
- [x] UAT return/refund membuat order delivered dengan stok awal 10.
- [x] Deduct inventory mengubah stok dari 10 menjadi 8.
- [x] Return request berjalan sampai status `refunded`.
- [x] Refund mengubah order menjadi `refunded`.
- [x] Restore inventory mengembalikan stok dari 8 menjadi 10.
- [x] Simulasi second refund pass tidak menambah stok lagi.
- [x] Setelah hardening return/refund, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## 19. Payment Production Guard Lokal — 26 Juni 2026, 16.59 WIB

- [x] Ditambahkan script ulang otomatis: `npm run test:payment-guards:local`.
- [x] Halaman `/payment/stub` memanggil `notFound()` saat `NODE_ENV=production`.
- [x] Server action payment stub melempar error saat `NODE_ENV=production`.
- [x] Checkout fail-closed jika Midtrans key kosong di production.
- [x] Checkout fail-closed jika Snap Midtrans gagal di production.
- [x] Re-initiate payment fail-closed jika Midtrans key kosong di production.
- [x] Re-initiate payment fail-closed jika Snap Midtrans gagal di production.
- [x] Webhook Midtrans fail-closed HTTP 503 jika server key kosong di production.
- [x] Webhook cancel memakai restore inventory idempotent dengan `metadata.inventory_restored_at`.
- [x] Setelah hardening payment guard, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## 20. Order Lifecycle dan Label Lokal — 26 Juni 2026, 17.08 WIB

- [x] Ditambahkan script ulang otomatis: `npm run test:order-lifecycle-label:local`.
- [x] Admin order action memakai `@midsite/domain` state machine.
- [x] Admin order action menolak transisi invalid sebelum update status.
- [x] Label pengiriman memakai scoped `fetchAdminOrderById` dan `fetchAdminOrderItems`.
- [x] Tenant pemilik dapat membuka label order: HTTP 200.
- [x] Tenant lain tidak dapat membuka label order: HTTP 404.
- [x] Label memuat nama penerima, nomor telepon, alamat, kurir/service, dan isi paket.
- [x] Label menyediakan tombol print.
- [x] Setelah UAT order label, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## 21. Superadmin No-Bypass Lokal — 26 Juni 2026, 17.32 WIB

- [x] Link langsung dari daftar merchant superadmin ke `localhost:3001?tenant=...` dihapus.
- [x] Link langsung dari detail merchant superadmin ke `localhost:3001?tenant=...` dihapus.
- [x] Daftar merchant superadmin sekarang memakai tombol internal `Detail` dan tombol eksternal hanya untuk storefront tenant.
- [x] Ditambahkan script ulang otomatis: `npm run test:superadmin-no-bypass:local`.
- [x] Guard memindai 31 file superadmin dan menolak local admin origin, tenant handoff ke admin, teks tombol admin merchant, serta `ADMIN_PUBLIC_ORIGIN` pada UI superadmin.
- [x] `npm run test:superadmin-no-bypass:local` lulus.
- [x] `npm run typecheck` lulus.
- [x] `npm test` lulus: **40 test**.

## 22. Plan/Quota Guard Lokal — 29 Juni 2026, 09.41 WIB

- [x] `getTenantQuota` memakai service auth header dan encode tenant id saat membaca subscription, produk, dan membership.
- [x] Create produk server-side memverifikasi session tenant aktif, role minimal staff, tenant form sesuai session, dan `quota.canAddProduct`.
- [x] Add staff server-side memverifikasi session tenant aktif, role minimal admin, tenant form sesuai session, dan `quota.canAddStaff`.
- [x] Create voucher server-side memverifikasi session tenant aktif, role minimal admin, tenant form sesuai session, dan fitur `voucher` paket aktif.
- [x] Toggle/delete voucher dibatasi ke `tenant_id` aktif.
- [x] Save theme/template server-side memverifikasi session tenant aktif, role minimal admin, tenant form sesuai session, dan `templatesForPlan(quota.planId)`.
- [x] Custom domain sudah dikunci ke session tenant aktif, fitur `customDomain`, dan `maxDomains`.
- [x] Ditambahkan script ulang otomatis: `npm run test:plan-quota-guards:local`.
- [x] `npm run test:plan-quota-guards:local` lulus.
- [x] `npm run typecheck` lulus.
- [x] `npm test` lulus: **40 test**.

## 23. Responsive/Mobile Guard Lokal — 29 Juni 2026, 09.56 WIB

- [x] Ditambahkan script ulang otomatis: `npm run test:responsive-guards:local`.
- [x] Guard memastikan storefront header fixed top dan memiliki spacer tinggi header.
- [x] Guard memastikan storefront bottom nav fixed bottom, memakai safe-area inset, dan tidak menampilkan `Lacak Pesanan` untuk customer yang sudah login.
- [x] Guard memastikan body storefront punya padding bawah mobile dan `overflow-x: hidden`.
- [x] Guard memastikan chat widget tidak muncul pada `/auth`.
- [x] Guard memastikan image zoom memakai portal, overlay `z-[9999]`, gesture pointer/wheel/double click, serta batas `max-width`/`max-height`.
- [x] Guard memastikan product detail image tetap `object-contain`, container `overflow-hidden`, dan thumbnail `overflow-x-auto`.
- [x] Guard memastikan admin `MainContent` punya `pb-24`, `overflow-x-hidden`, dan offset sidebar desktop.
- [x] Guard memastikan admin mobile bottom nav fixed bottom dengan safe-area.
- [x] Guard memastikan superadmin shell memakai `overflow-x-hidden`, top padding untuk fixed topbar, dan mobile menu scrollable.
- [x] `npm run test:responsive-guards:local` lulus.
- [x] `npm run typecheck` lulus.
- [x] `npm test` lulus: **40 test**.
- [x] Smoke HTTP UI route setelah dev server start:
  - `http://demo.localhost:3000/`: HTTP 200.
  - `http://demo.localhost:3000/shop`: HTTP 200.
  - `http://demo.localhost:3000/auth`: HTTP 200.
  - `http://localhost:3001/login`: HTTP 200.
  - `http://localhost:3002/login`: HTTP 200.
- [x] `http://demo.localhost:3000/api/health` kembali HTTP 200 healthy setelah Docker/dev database ready dan migration 001-037 lulus ulang.

## 24. Rerun Health dan Guard Lokal — 29 Juni 2026, 11.10 WIB

- [x] Docker Desktop daemon ready.
- [x] Docker dev stack aktif: Postgres healthy, PostgREST, Insforge, dan Mailhog berjalan.
- [x] `npm run db:migrate` lulus untuk migration **001-037**.
- [x] `http://demo.localhost:3000/api/health`: HTTP 200, body `status=healthy`, `app=ok`, `db=ok`.
- [x] `http://demo.localhost:3000/`: HTTP 200.
- [x] `http://demo.localhost:3000/shop`: HTTP 200.
- [x] `http://demo.localhost:3000/auth`: HTTP 200.
- [x] `http://localhost:3001/login`: HTTP 200.
- [x] `http://localhost:3002/login`: HTTP 200.
- [x] `npm run test:responsive-guards:local` lulus.
- [x] `npm run test:plan-quota-guards:local` lulus.
- [x] `npm run test:superadmin-no-bypass:local` lulus.
- [x] `npm run test:customer-surface:local` lulus, termasuk customer auth, alamat, wishlist, voucher invalid, tracking invalid, invoice auth, chat pelanggan, Live Support merchant-platform, reply/close superadmin, dan guard payment stub production.

## 25. Full Local Regression — 29 Juni 2026, 11.20 WIB

- [x] `npm run test:payments:local` lulus:
  - order settlement menjadi `paid`;
  - webhook event tercatat satu kali;
  - webhook duplikat idempotent;
  - billing tenant menjadi `pro/active`;
  - billing transaction `paid`;
  - invoice subscription tercatat satu;
  - signature invalid ditolak.
- [x] `npm run test:cross-tenant:local` lulus:
  - admin tenant A tidak bisa patch product tenant B: HTTP 404;
  - admin tenant A tidak bisa add variant/image tenant B: HTTP 403;
  - admin tenant A tidak bisa export order tenant B: HTTP 403;
  - admin tenant A tidak bisa list/read chat tenant B: HTTP 403;
  - customer tenant B tidak bisa akses invoice tenant A: HTTP 404;
  - product tenant B tidak berubah.
- [x] `npm run test:return-refund:local` lulus:
  - return request dibuat;
  - final return status `refunded`;
  - order status `refunded`;
  - stok 10 -> 8 -> 10;
  - restore inventory idempotent.
- [x] `npm run test:payment-guards:local` lulus:
  - payment stub page/action disabled di production;
  - checkout dan re-initiate fail-closed tanpa key atau saat Snap error;
  - webhook Midtrans fail-closed tanpa key;
  - cancel webhook restore inventory idempotent.
- [x] `npm run test:order-lifecycle-label:local` lulus:
  - admin order memakai state machine guard;
  - owner tenant dapat membuka label: HTTP 200;
  - tenant lain ditolak: HTTP 404;
  - label memuat penerima, kurir, item, dan print button.
- [x] `npm run test:superadmin:local` lulus:
  - no cookie, forged cookie, expired session, dan wrong username ditolak HTTP 307;
  - session valid membuka Langganan dan API chats HTTP 200;
  - forged admin cookie ditolak.
- [x] `npm run typecheck` lulus.
- [x] `npm test` lulus: **40 test**.

## 26. Midtrans Activation Prep — 29 Juni 2026

- [x] Landing page `localhost:3003` dicek sebagai sumber review produk/harga Midtrans.
- [x] Harga Pro di landing diganti dari `Rp 99K` menjadi `Rp 99.000`.
- [x] Harga Business di landing diganti dari `Rp 299K` menjadi `Rp 299.000`.
- [x] CTA Business diganti dari kontak sales menjadi pilihan paket langsung.
- [x] Ditambahkan catatan bahwa biaya payment gateway dan layanan pengiriman mengikuti ketentuan penyedia masing-masing.
- [x] Brand marquee diganti dari nama brand besar menjadi kategori merchant/segmen UMKM agar tidak terlihat sebagai klaim dummy.
- [x] Footer legal ditambah link `Refund Policy`.
- [x] Halaman `landing/src/app/refund/page.tsx` ditambahkan.
- [x] Dokumen `deploy/MIDTRANS_ACTIVATION_RESPONSE.md` dibuat berisi checklist website, daftar screenshot flow transaksi, dan template email balasan ke Midtrans.
- [x] `npm run build` di folder `landing` lulus dan route `/refund` ikut prerender.

## 27. Payment Strategy V1 — 29 Juni 2026

- [x] Diputuskan Midtrans Merchant v1 dipakai untuk subscription tenant ke Midsite, bukan untuk menampung saldo customer tenant.
- [x] Alur subscription v1: tenant bayar paket Pro/Business ke Midsite melalui Midtrans Merchant Midsite.
- [x] Alur customer tenant v1: gunakan manual payment/COD/QRIS tenant agar dana langsung masuk ke tenant.
- [x] Model saldo tenant/withdraw internal tidak masuk scope go-live v1 karena menambah risiko ledger, payout, refund/dispute, dan compliance dana pihak ketiga.
- [x] Roadmap fase berikutnya: tenant dapat memasukkan payment gateway mereka sendiri agar settlement customer langsung ke tenant.
- [x] Roadmap fase lanjutan: aggregator/saldo tenant hanya setelah legal/compliance dan kerja sama payment provider siap.

## 28. Manual Payment Customer Tenant — 29 Juni 2026

- [x] Checkout customer tenant membuat order manual dengan `payment_provider_token` prefiks `MANUAL-`.
- [x] Checkout customer tenant tidak memanggil Midtrans Snap, sehingga dana customer tenant tidak masuk ke merchant Midsite.
- [x] Admin tenant memiliki pengaturan pembayaran customer: bank, nomor rekening, nama pemilik rekening, label QRIS, instruksi, dan toggle COD.
- [x] Storefront menampilkan pilihan Transfer Bank/QRIS Toko dan COD jika diaktifkan tenant.
- [x] Detail order customer menampilkan instruksi pembayaran manual saat status masih `pending_payment`.
- [x] Polling/sync Midtrans dilewati untuk order manual agar tidak memanggil status API Midtrans untuk order non-Midtrans.
- [x] Admin tenant tetap dapat memakai aksi `Tandai Paid` setelah pembayaran manual diverifikasi.
- [x] Ditambahkan guard otomatis `npm run test:manual-payment-v1:local`.
- [x] `npm run test:manual-payment-v1:local` lulus.
- [x] Ditambahkan UAT flow otomatis `npm run test:manual-payment-v1-flow:local`.
- [x] `npm run test:manual-payment-v1-flow:local` lulus:
  - checkout storefront HTTP 200;
  - checkout menampilkan Transfer Bank/QRIS Toko dan COD;
  - checkout tidak lagi menampilkan copy Midtrans customer lama;
  - detail order manual HTTP 200 dan menampilkan instruksi pembayaran;
  - detail order manual tidak menampilkan tombol bayar online;
  - admin settings dan admin order detail HTTP 200;
  - admin order detail menampilkan aksi `Tandai Paid`;
  - simulasi verifikasi admin mengubah order menjadi `paid`.
- [x] `npm run typecheck` lulus setelah perubahan manual payment.

## 29. Local Regression Rerun — 29 Juni 2026

- [x] `npm run test:responsive-guards:local` lulus.
- [x] `npm run test:plan-quota-guards:local` lulus.
- [x] `npm run test:superadmin-no-bypass:local` lulus.
- [x] `npm run test:customer-surface:local` lulus:
  - customer register/login/logout;
  - alamat customer;
  - wishlist add/list/delete;
  - voucher invalid ditolak;
  - tracking invalid HTTP 404;
  - Pesanan Saya HTTP 200;
  - invoice customer HTTP 200 dan unauthorized HTTP 401;
  - chat pelanggan scoped;
  - live support merchant tampil di superadmin;
  - chat pelanggan tenant tidak bocor ke superadmin;
  - close support menjadi `closed`.
- [x] `npm run test:cross-tenant:local` lulus:
  - admin tenant A ditolak akses product/order/chat tenant B;
  - customer tenant B ditolak akses invoice tenant A;
  - own export tenant A HTTP 200.
- [x] `npm run test:return-refund:local` lulus:
  - return request sampai `refunded`;
  - order menjadi `refunded`;
  - stok restore 10 -> 8 -> 10 dan idempotent.
- [x] `npm run test:order-lifecycle-label:local` lulus:
  - state machine guard aktif;
  - label owner HTTP 200;
  - cross-tenant label HTTP 404;
  - label memuat penerima, kurir, item, dan tombol print.
- [x] `npm run test:payment-guards:local` lulus:
  - payment stub disabled production;
  - payment gateway fail-closed tanpa key/Snap error;
  - webhook fail-closed tanpa key;
  - cancel webhook restore inventory idempotent.
- [x] `npm run test:superadmin:local` lulus:
  - no cookie/forged/expired/wrong username ditolak HTTP 307;
  - subscriptions dan chats API valid HTTP 200;
  - forged admin cookie ditolak.
- [x] `npm run test:payments:local` lulus:
  - order webhook settlement menjadi `paid`;
  - webhook duplikat idempotent;
  - billing tenant menjadi `pro/active`;
  - billing transaction `paid`;
  - invoice tercatat satu;
  - signature invalid ditolak.
- [x] `npm run build` lulus untuk admin, storefront, dan superadmin.
- [ ] `npm run preflight:production` masih gagal 27 error karena `.env.production` masih placeholder dan credential/domain production belum tersedia.

## Sign-off

| Area | Penanggung jawab | Tanggal | Status/Bukti |
|---|---|---|---|
| Engineering | Codex + Owner | 23 Juni 2026, 15.35 WIB | Migration 001–037, build, typecheck, 40 test, payment lifecycle, session, dan kalkulasi ongkir lulus lokal |
| Security | Codex + Owner | 23 Juni 2026 | RLS dan endpoint privat lulus lokal; cross-tenant UI masih perlu UAT |
| Payment | Codex + Owner | 23 Juni 2026 | Lifecycle dan idempotensi lulus lokal; transaksi production menunggu Midtrans |
| Operations |  |  | Restore lokal lulus; offsite backup dan monitoring belum tersedia |
| Product/UAT |  |  | Customer API lokal lulus; UI/mobile dan order E2E belum lengkap |
| Legal/Business |  |  |  |

## Blocker Eksternal Saat Ini

1. Hosting dan domain belum dibeli.
2. Midtrans belum diaktifkan untuk production.
3. Biteship belum memiliki API key valid; fallback hanya aktif lokal dan dinonaktifkan secara default pada production.
4. SMTP domain, SPF/DKIM/DMARC, dan Google OAuth production belum tersedia.
5. Object storage serta bucket backup S3/R2 belum tersedia.
6. UAT perangkat nyata dan pembayaran end-to-end belum dilakukan.
7. Tersisa 2 advisory moderate PostCSS internal Next.js; tidak ada advisory high/critical.
