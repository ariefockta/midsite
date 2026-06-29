# Local UAT Report - 23 Juni 2026

Lingkungan: Windows development, Docker local, Midtrans non-production, tanpa domain/hosting production.

## Lulus

| Area | Hasil |
|---|---|
| Backend Docker | PostgreSQL, PostgREST, Insforge, dan MailHog berjalan |
| Migration | Migration 001–037 berhasil diterapkan ulang secara idempotent |
| Storefront | Home, shop, detail produk, cart, checkout, auth, dan tracking merespons HTTP 200 |
| Admin | Login merespons HTTP 200 setelah cache `.next` generated dibersihkan |
| Superadmin | Login merespons HTTP 200 |
| Healthcheck | HTTP 200, app dan database `ok`, response `no-store` |
| Customer auth | Registrasi akun dummy berhasil |
| Customer session | Endpoint privat dapat diakses dengan signed session |
| Alamat customer | Tambah dan list alamat dummy berhasil |
| Wishlist | Tambah dan list wishlist dummy berhasil |
| Chat pelanggan | Buat percakapan dan baca pesan dengan signed chat access berhasil |
| Voucher | Kode tidak valid ditolak dengan `reason=not_found` |
| Tracking guest | Order tidak valid tidak membocorkan data |
| Wilayah Indonesia | Pencarian provinsi dan kota berhasil |
| Input wilayah salah | Tidak lagi menghasilkan HTTP 500; mengembalikan daftar kosong |
| RLS | Customer, alamat, OTP, order, chat, webhook, audit, dan email log tidak dapat dibaca role anon |
| Tenant security | Tabel sensitif hanya memiliki policy authenticated/project_admin yang sesuai |
| Backup database | Dump menggunakan PostgreSQL client 15 yang kompatibel |
| Restore database | Restore penuh berhasil pada container PostgreSQL terisolasi |
| Data hasil restore | 29 tabel public, 3 tenant, dan 8 produk terverifikasi |
| Backup storage | Volume Insforge Storage dapat diarsipkan dan dibaca kembali |
| Origin pengiriman tenant | Form alamat asal/pickup tersedia di Pengaturan admin dan kode pos dipakai oleh kalkulasi ongkir |
| Script backup | Sintaks `backup.sh` dan `verify-backup.sh` valid pada Bash Linux |
| Tests | 40 automated tests lulus |
| Typecheck | Storefront, admin, domain, dan shared lulus |
| Build | Production build storefront, admin, dan superadmin lulus pada rerun 23 Juni 2026 |
| Compose | Konfigurasi production Compose valid |
| Dependency audit | Vitest 4.1.9 menutup advisory critical/high; tersisa 2 advisory moderate PostCSS internal Next.js 15.5.18 |
| Webhook order customer | Signature invalid ditolak 401; settlement valid mengubah order menjadi `paid` |
| Idempotency order | Webhook settlement yang dikirim dua kali hanya menghasilkan satu event |
| Billing tenant-platform | Settlement valid mengubah subscription demo dari Starter ke Pro sementara |
| Invoice subscription | Satu invoice paid dibuat dengan nominal paket yang benar |
| Idempotency billing | Webhook billing yang dikirim dua kali tidak menggandakan invoice |
| Cleanup transaksi UAT | Subscription kembali `starter:active`; order, event, billing, dan invoice dummy terhapus |
| Session superadmin | Tanpa cookie, cookie palsu, expired, dan username salah semuanya redirect 307 ke login |
| Akses superadmin valid | Session valid membuka Langganan dan API chat dengan HTTP 200 |
| Session admin | Cookie admin palsu ditolak dan redirect 307 ke login |
| Data fisik produk | Varian menyimpan berat gram serta panjang, lebar, dan tinggi paket |
| Perhitungan berat | Dua unit × 1.000 gram menghasilkan total berat 2.000 gram |
| Manipulasi berat client | Parameter URL `weight=1` diabaikan; berat dihitung ulang dari database dan cart |
| Validasi ongkir checkout | Kurir, layanan, harga produk, dan biaya ongkir dihitung serta divalidasi ulang di server |
| Shipping fallback production | Flat-rate fallback tidak aktif otomatis pada production |
| Kesesuaian payload Biteship | Berat dikirim dalam gram, dimensi dalam sentimeter, kuantitas per item, dan kode pos sebagai angka sesuai dokumentasi resmi |

Semua akun, alamat, wishlist, dan chat dummy yang dibuat selama UAT telah dihapus.

## Rerun Verifikasi 15.35 WIB

- Migration 001–037: lulus.
- 40 unit test: lulus dengan Vitest 4.1.9.
- Typecheck admin, storefront, domain, dan shared: lulus.
- Build admin, storefront, dan superadmin: lulus.
- Payment lifecycle dan idempotensi: lulus.
- Session admin/superadmin: lulus.
- API ongkir menolak berat client dan menghasilkan total berat server 2.000 gram: lulus.
- Storefront health/home, admin login, dan superadmin login: HTTP 200.
- Production preflight: gagal sesuai ekspektasi dengan 27 error placeholder/credential.

## Diperbaiki selama UAT

- API wilayah sekarang menangani nama provinsi/kota yang tidak valid tanpa error 500.
- Backup memakai `postgres:15-alpine` agar versi `pg_dump` sama dengan PostgreSQL server.
- Restore drill memakai database terisolasi dengan `pg_cron` dan role PostgREST yang diperlukan.
- Payload rate Biteship dilengkapi data item standar.
- Kode pos origin Biteship tidak lagi hardcoded; dibaca dari pengaturan masing-masing tenant.
- Middleware admin sekarang memverifikasi signature cookie, bukan hanya keberadaan cookie.
- Server action kontrol subscription superadmin sekarang memverifikasi session.
- Session superadmin terikat ke username yang dikonfigurasi dan cookie memakai `SameSite=Strict`.
- Renewal cron menggunakan service authorization dan downgrade gagal bayar kembali ke Starter aktif.
- Halaman Langganan superadmin menampilkan ledger transaksi tenant ke platform.
- Berat produk tidak lagi hardcoded 1 kg pada checkout; berat dihitung per varian dan kuantitas.
- Checkout tidak lagi mempercayai harga produk atau biaya ongkir yang dikirim browser.
- Data dimensi paket diteruskan per item ke request tarif Biteship.
- Checkout customer login tanpa nomor telepon sekarang diarahkan ke profil untuk melengkapi telepon sebelum bisa melanjutkan checkout.
- Profil customer menerima parameter `next` sehingga setelah nomor telepon disimpan customer dapat kembali ke checkout.

## Rerun Tambahan 26 Juni 2026, 09.08 WIB

- `npm run typecheck --workspace=@midsite/storefront`: lulus.
- `npm test`: lulus, 40 test.
- Verifikasi kode: hapus alamat customer tersedia di UI Akun > Alamat dan server action mengunci operasi ke tenant serta customer session aktif.

## Rerun Otomatis 26 Juni 2026, 09.50 WIB

- Docker dev stack aktif: Postgres, PostgREST, Insforge, dan Mailhog berjalan.
- Migration 001-037 lulus ulang.
- `npm run typecheck`: lulus untuk admin, storefront, domain, dan shared.
- `npm test`: lulus, 40 test.
- `npm audit --audit-level=moderate`: tidak ada high/critical; tersisa 2 moderate PostCSS internal Next.js.
- `npm run test:payments:local`: lulus, termasuk order paid, billing tenant aktif, invoice tercatat, webhook duplikat aman, dan signature invalid ditolak.
- `npm run test:superadmin:local`: lulus, termasuk penolakan sesi kosong/palsu/expired/username salah dan cookie admin palsu.
- Endpoint:
  - `http://demo.localhost:3000/api/health`: HTTP 200.
  - `http://demo.localhost:3000/`: HTTP 200.
  - `http://localhost:3001/login`: HTTP 200.
  - `http://localhost:3002/login`: HTTP 200.
- `npm run preflight:production`: gagal sesuai ekspektasi dengan 27 error placeholder/credential production.

## UAT Customer dan Live Support 26 Juni 2026, 10.02 WIB

- Ditambahkan script otomatis `npm run test:customer-surface:local`.
- Customer password register/login/logout lulus.
- Alamat customer dapat dibuat dan dibaca.
- Wishlist dapat ditambah, dibaca, dan dihapus.
- Voucher invalid ditolak tanpa error server.
- Tracking order invalid mengembalikan HTTP 404 tanpa bocor data.
- Pesanan Saya menampilkan order milik customer login.
- Invoice dapat diunduh pemilik order dan akses tanpa session ditolak HTTP 401.
- Chat pelanggan storefront dibuat dan hanya dapat dibaca dengan signed chat access; akses tanpa signed cookie ditolak HTTP 403.
- Live Support merchant-platform dibuat dari admin dan tampil di superadmin.
- Chat pelanggan tenant tidak muncul di daftar Live Support superadmin.
- Superadmin dapat membalas dan menutup Live Support; status menjadi `closed`.
- Guard payment stub production terverifikasi dari kode.
- Setelah UAT tambahan, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## Cross-Tenant Security 26 Juni 2026, 15.16 WIB

- Ditambahkan script otomatis `npm run test:cross-tenant:local`.
- Admin product proxy dikunci ke tenant aktif sebelum `add_variant`, `add_image`, dan `patch_product`.
- Order CSV export admin dikunci ke tenant aktif.
- Admin session tenant A tidak bisa patch product tenant B; product tenant B tidak berubah.
- Admin session tenant A tidak bisa add variant/gambar pada product tenant B.
- Admin session tenant A tidak bisa export order tenant B, tetapi tetap bisa export order tenant A dan CSV tidak memuat order tenant B.
- Admin session tenant A tidak bisa list/read chat tenant B.
- Customer tenant B tidak bisa mengunduh invoice order tenant A.
- Setelah hardening, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## Return/Refund dan Inventory 26 Juni 2026, 16.14 WIB

- Admin order helper sekarang memakai service auth header untuk fetch/update order dan order item.
- Transition order ke `cancelled` atau `refunded` mengembalikan stok berdasarkan order item.
- Restore stok memakai flag `metadata.inventory_restored_at` agar idempotent dan tidak menambah stok dobel.
- Ditambahkan script otomatis `npm run test:return-refund:local`.
- UAT lokal membuat order delivered, deduct stok 10 menjadi 8, memproses return sampai `refunded`, lalu restore stok menjadi 10.
- Simulasi second refund pass tidak menambah stok lagi.
- Setelah hardening return/refund, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## Payment Production Guard 26 Juni 2026, 16.59 WIB

- Ditambahkan script otomatis `npm run test:payment-guards:local`.
- Halaman `/payment/stub` 404/notFound saat production.
- Server action payment stub disabled saat production.
- Checkout dan re-initiate payment fail-closed saat Midtrans key kosong atau Snap Midtrans gagal di production.
- Webhook Midtrans fail-closed HTTP 503 saat server key kosong di production.
- Webhook cancel memakai restore inventory idempotent dengan `metadata.inventory_restored_at`.
- Setelah hardening payment guard, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## Order Lifecycle dan Label 26 Juni 2026, 17.08 WIB

- Ditambahkan script otomatis `npm run test:order-lifecycle-label:local`.
- Admin order action memakai domain state machine dan menolak transisi invalid sebelum update status.
- Label pengiriman memakai scoped admin order fetch.
- Tenant pemilik dapat membuka label order dengan HTTP 200.
- Tenant lain ditolak dengan HTTP 404.
- Label memuat penerima, telepon, alamat, kurir/service, isi paket, dan print button.
- Setelah UAT order label, `npm run typecheck` lulus dan `npm test` tetap lulus 40 test.

## Superadmin No-Bypass 26 Juni 2026, 17.32 WIB

- Link langsung dari superadmin ke admin tenant (`localhost:3001?tenant=...`) dihapus dari daftar merchant dan detail merchant.
- Daftar merchant memakai tombol internal `Detail`; akses admin tenant tidak lagi diberikan lewat UI superadmin.
- Ditambahkan script otomatis `npm run test:superadmin-no-bypass:local`.
- Guard memindai 31 file superadmin dan menolak origin admin lokal, handoff tenant ke admin, teks tombol admin merchant, dan `ADMIN_PUBLIC_ORIGIN` pada UI superadmin.
- `npm run test:superadmin-no-bypass:local` lulus.
- `npm run typecheck` lulus.
- `npm test` lulus, 40 test.

## Plan/Quota Guard 29 Juni 2026, 09.41 WIB

- `getTenantQuota` memakai service auth header dan encode tenant id saat membaca subscription, produk, dan membership.
- Create produk server-side memverifikasi session tenant aktif, role minimal staff, tenant form sesuai session, dan quota produk paket aktif.
- Add staff server-side memverifikasi session tenant aktif, role minimal admin, tenant form sesuai session, dan quota staff paket aktif.
- Create voucher server-side memverifikasi session tenant aktif, role minimal admin, tenant form sesuai session, dan fitur voucher paket aktif.
- Toggle/delete voucher dibatasi ke tenant aktif.
- Save theme/template server-side memverifikasi session tenant aktif, role minimal admin, tenant form sesuai session, dan entitlement template paket aktif.
- Custom domain tetap dikunci ke session tenant aktif, fitur custom domain, dan max domain paket.
- Ditambahkan script otomatis `npm run test:plan-quota-guards:local`.
- `npm run test:plan-quota-guards:local` lulus.
- `npm run typecheck` lulus.
- `npm test` lulus, 40 test.

## Responsive/Mobile Guard 29 Juni 2026, 09.56 WIB

- Ditambahkan script otomatis `npm run test:responsive-guards:local`.
- Guard memastikan storefront fixed header, spacer header, bottom nav fixed, safe-area padding, dan body `overflow-x: hidden`.
- Guard memastikan chat widget tidak muncul pada `/auth`.
- Guard memastikan image zoom memakai portal, overlay tinggi, pointer/wheel/double-click gesture, serta batas ukuran viewport.
- Guard memastikan product detail image tetap `object-contain`, container `overflow-hidden`, dan thumbnail horizontal scroll.
- Guard memastikan admin mobile shell punya bottom padding, `overflow-x-hidden`, dan bottom nav safe-area.
- Guard memastikan superadmin mobile shell punya top padding untuk fixed topbar, `overflow-x-hidden`, dan mobile menu scrollable.
- `npm run test:responsive-guards:local` lulus.
- `npm run typecheck` lulus.
- `npm test` lulus, 40 test.
- Dev server berhasil start:
  - storefront port 3000;
  - admin port 3001;
  - superadmin port 3002.
- Smoke HTTP route UI:
  - `http://demo.localhost:3000/`: HTTP 200.
  - `http://demo.localhost:3000/shop`: HTTP 200.
  - `http://demo.localhost:3000/auth`: HTTP 200.
  - `http://localhost:3001/login`: HTTP 200.
  - `http://localhost:3002/login`: HTTP 200.
- Health endpoint sempat HTTP 503 dengan body `{"status":"degraded","checks":{"app":"ok","db":"unreachable"}}` karena Docker Desktop daemon belum siap saat rerun awal.

## Rerun Health dan Guard 29 Juni 2026, 11.10 WIB

- Docker Desktop daemon ready.
- Docker dev stack aktif: Postgres healthy, PostgREST, Insforge, dan Mailhog berjalan.
- `npm run db:migrate` lulus untuk migration 001-037.
- `http://demo.localhost:3000/api/health`: HTTP 200, body `status=healthy`, `app=ok`, `db=ok`.
- `http://demo.localhost:3000/`: HTTP 200.
- `http://demo.localhost:3000/shop`: HTTP 200.
- `http://demo.localhost:3000/auth`: HTTP 200.
- `http://localhost:3001/login`: HTTP 200.
- `http://localhost:3002/login`: HTTP 200.
- `npm run test:responsive-guards:local` lulus.
- `npm run test:plan-quota-guards:local` lulus.
- `npm run test:superadmin-no-bypass:local` lulus.
- `npm run test:customer-surface:local` lulus, termasuk customer auth, alamat, wishlist, voucher invalid, tracking invalid, invoice auth, chat pelanggan, Live Support merchant-platform, reply/close superadmin, dan guard payment stub production.

## Full Local Regression 29 Juni 2026, 11.20 WIB

- `npm run test:payments:local` lulus:
  - order settlement menjadi `paid`;
  - webhook event tercatat satu kali;
  - webhook duplikat idempotent;
  - billing tenant menjadi `pro/active`;
  - billing transaction `paid`;
  - invoice subscription tercatat satu;
  - signature invalid ditolak.
- `npm run test:cross-tenant:local` lulus:
  - admin tenant A tidak bisa patch product tenant B: HTTP 404;
  - admin tenant A tidak bisa add variant/image tenant B: HTTP 403;
  - admin tenant A tidak bisa export order tenant B: HTTP 403;
  - admin tenant A tidak bisa list/read chat tenant B: HTTP 403;
  - customer tenant B tidak bisa akses invoice tenant A: HTTP 404;
  - product tenant B tidak berubah.
- `npm run test:return-refund:local` lulus:
  - return request dibuat;
  - final return status `refunded`;
  - order status `refunded`;
  - stok 10 -> 8 -> 10;
  - restore inventory idempotent.
- `npm run test:payment-guards:local` lulus:
  - payment stub page/action disabled di production;
  - checkout dan re-initiate fail-closed tanpa key atau saat Snap error;
  - webhook Midtrans fail-closed tanpa key;
  - cancel webhook restore inventory idempotent.
- `npm run test:order-lifecycle-label:local` lulus:
  - admin order memakai state machine guard;
  - owner tenant dapat membuka label: HTTP 200;
  - tenant lain ditolak: HTTP 404;
  - label memuat penerima, kurir, item, dan print button.
- `npm run test:superadmin:local` lulus:
  - no cookie, forged cookie, expired session, dan wrong username ditolak HTTP 307;
  - session valid membuka Langganan dan API chats HTTP 200;
  - forged admin cookie ditolak.
- `npm run typecheck` lulus.
- `npm test` lulus, 40 test.

## Midtrans Activation Prep 29 Juni 2026

- Landing page `localhost:3003` dicek sebagai sumber review produk/harga Midtrans.
- Harga Pro di landing diganti dari `Rp 99K` menjadi `Rp 99.000`.
- Harga Business di landing diganti dari `Rp 299K` menjadi `Rp 299.000`.
- CTA Business diganti dari kontak sales menjadi pilihan paket langsung.
- Ditambahkan catatan bahwa biaya payment gateway dan layanan pengiriman mengikuti ketentuan penyedia masing-masing.
- Brand marquee diganti dari nama brand besar menjadi kategori merchant/segmen UMKM agar tidak terlihat sebagai klaim dummy.
- Footer legal ditambah link `Refund Policy`.
- Halaman `landing/src/app/refund/page.tsx` ditambahkan.
- Dokumen `deploy/MIDTRANS_ACTIVATION_RESPONSE.md` dibuat berisi checklist website, daftar screenshot flow transaksi, dan template email balasan ke Midtrans.
- `npm run build` di folder `landing` lulus dan route `/refund` ikut prerender.

## Payment Strategy V1 29 Juni 2026

- Midtrans Merchant v1 dipakai untuk subscription tenant ke Midsite.
- Transaksi customer tenant v1 tidak memakai saldo/escrow Midsite.
- Customer tenant v1 diarahkan ke manual payment/COD/QRIS tenant agar dana langsung masuk ke tenant.
- Model saldo tenant/withdraw internal tidak masuk scope go-live v1 karena menambah risiko ledger, payout, refund/dispute, dan compliance dana pihak ketiga.
- Roadmap fase berikutnya: tenant dapat memasukkan payment gateway mereka sendiri agar settlement customer langsung ke tenant.
- Roadmap fase lanjutan: aggregator/saldo tenant hanya setelah legal/compliance dan kerja sama payment provider siap.

## Manual Payment Customer Tenant 29 Juni 2026

- Checkout customer tenant sekarang membuat order manual dengan token `MANUAL-...`, bukan transaksi Midtrans Snap.
- Admin tenant memiliki pengaturan pembayaran customer: bank, nomor rekening, pemilik rekening, label QRIS, instruksi, dan toggle COD.
- Storefront checkout menampilkan opsi Transfer Bank/QRIS Toko dan COD jika diaktifkan.
- Detail order customer menampilkan instruksi manual saat status masih `pending_payment`.
- Sync status Midtrans dilewati untuk order manual agar tidak ada request status Midtrans untuk order non-Midtrans.
- Admin tenant tetap dapat menandai order manual sebagai `paid` setelah verifikasi.
- Ditambahkan dan dijalankan guard `npm run test:manual-payment-v1:local`; hasil lulus.
- Ditambahkan dan dijalankan UAT flow `npm run test:manual-payment-v1-flow:local`; hasil lulus:
  - checkout storefront HTTP 200;
  - checkout menampilkan Transfer Bank/QRIS Toko dan COD;
  - checkout tidak menampilkan copy Midtrans customer lama;
  - detail order manual HTTP 200 dan menampilkan instruksi pembayaran;
  - detail order manual tidak menampilkan tombol bayar online;
  - admin settings dan admin order detail HTTP 200;
  - admin order detail menampilkan aksi `Tandai Paid`;
  - simulasi verifikasi admin mengubah order menjadi `paid`.
- `npm run typecheck` lulus setelah perubahan ini.

## Local Regression Rerun 29 Juni 2026

- `npm run test:responsive-guards:local`: lulus.
- `npm run test:plan-quota-guards:local`: lulus.
- `npm run test:superadmin-no-bypass:local`: lulus.
- `npm run test:customer-surface:local`: lulus, termasuk customer auth, alamat, wishlist, voucher invalid, tracking invalid, invoice auth, chat pelanggan, live support merchant-superadmin, dan close support.
- `npm run test:cross-tenant:local`: lulus untuk isolasi product, order export, chat, dan invoice lintas tenant.
- `npm run test:return-refund:local`: lulus; return sampai `refunded`, order `refunded`, stok restore idempotent.
- `npm run test:order-lifecycle-label:local`: lulus; state machine dan label pengiriman scoped tenant.
- `npm run test:payment-guards:local`: lulus; payment stub dan Midtrans guard production tetap fail-closed.
- `npm run test:superadmin:local`: lulus; session invalid ditolak dan session valid dapat membuka subscriptions/chats API.
- `npm run test:payments:local`: lulus; order webhook, billing tenant-platform, invoice, idempotensi, dan signature invalid aman.
- `npm run build`: lulus untuk admin, storefront, dan superadmin.
- `npm run preflight:production`: masih gagal 27 error karena `.env.production` masih placeholder dan domain/credential production belum tersedia.

## Belum dapat diverifikasi

| Area | Alasan |
|---|---|
| Domain, wildcard subdomain, TLS, firewall | Hosting dan domain belum tersedia |
| Midtrans production | Akun belum go-live |
| Biteship | API key valid belum tersedia; flat-rate fallback hanya aktif lokal dan production fail-closed |
| Google OAuth production | Membutuhkan domain dan redirect URL production |
| SMTP production, SPF, DKIM, DMARC | Membutuhkan domain email production |
| Upload object storage production | Membutuhkan bucket/provider production |
| Backup offsite S3/R2 | Membutuhkan bucket dan credential production |
| Responsive visual perangkat nyata | Browser internal tidak tersedia; perlu UAT Chrome Android dan Safari iPhone |
| Pembayaran end-to-end | Membutuhkan checkout interaktif dan transaksi Midtrans sandbox/production |
| Biteship end-to-end | Menunggu key valid; key lokal terdeteksi placeholder dan API merespons HTTP 400 |
| Berat volumetrik Biteship | Menunggu key valid dan pembandingan hasil tarif dengan dashboard Biteship |
| Recurring charge nyata | Membutuhkan saved card token Midtrans yang valid |

## Blocker sebelum go-live

1. Isi `.env.production` hingga `npm run preflight:production` lulus.
2. Beli hosting/domain dan aktifkan DNS/TLS wildcard.
3. Aktifkan Midtrans production dan uji webhook serta refund.
4. Buat akun Biteship/key valid dan isi alamat origin setiap tenant pada menu Pengaturan.
5. Siapkan SMTP/domain email dan Google OAuth redirect production.
6. Siapkan object storage serta bucket backup offsite.
7. Jalankan UAT visual mobile dan sign-off pada `GO_LIVE_CHECKLIST.md`.
8. Pantau rilis Next.js yang membawa PostCSS internal >= 8.5.10; jangan jalankan `npm audit fix --force` karena menyarankan downgrade Next.js.
