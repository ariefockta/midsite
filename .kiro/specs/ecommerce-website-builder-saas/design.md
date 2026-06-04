# Design Document

## Overview

Dokumen ini mendefinisikan rancangan teknis untuk **SaaS Website Builder Ecommerce** sebagaimana didefinisikan pada `requirements.md`. Platform ini adalah aplikasi multi-tenant berbasis web yang melayani dua jenis trafik utama:

1. **Storefront publik** — toko online milik tenant yang diakses oleh Customer akhir melalui subdomain Platform (`{merchant}.platform.com`) atau Custom_Domain (`namamerchant.com`).
2. **Admin dashboard merchant** — aplikasi web yang digunakan Merchant/Staff untuk mengelola katalog, pesanan, tema, billing, dan integrasi.

Arsitektur menganut prinsip **shared database, shared schema** dengan kolom `tenant_id` pada setiap tabel domain (Requirement 2.1). Isolasi tenant ditegakkan oleh kombinasi: middleware resolusi tenant dari konteks request, query layer yang menyuntikkan filter `tenant_id` secara wajib, dan validasi otorisasi pada layer service.

Pembayaran transaksi storefront menggunakan **Midtrans Snap** (Requirement 12), billing recurring SaaS menggunakan **Midtrans Recurring/Subscription** (Requirement 20), dan pengiriman menggunakan agregator kurir (**Biteship** sebagai pilihan utama, dengan abstraksi yang memungkinkan **RajaOngkir** sebagai pengganti — Requirement 10).

Tujuan utama design:

- Menjamin **isolasi data tenant** secara struktural (tidak hanya pada layer aplikasi).
- Menjamin **idempotency** pada checkout, webhook pembayaran, dan webhook pengiriman (Requirement 22.4, 22.5, 22.10).
- Menjamin **atomicity** transisi Order_Status, perubahan Inventory, dan penghitung Voucher (Requirement 6.2, 9.6, 12.6).
- Memberikan dasar untuk **property-based testing** atas correctness properties di Requirement 22.

### Ringkasan Tumpukan Teknologi

Backend Platform ini dibangun di atas **Insforge** — Backend-as-a-Service (BaaS) open-source yang menyediakan PostgreSQL terkelola, Auth (JWT + OAuth), Storage (object storage), Functions (serverless Deno/TypeScript), Realtime, Row-Level Security (RLS), dan AI Gateway dalam satu platform. Pemilihan Insforge mengurangi boilerplate API/CRUD secara signifikan, memberikan RLS native untuk isolasi multi-tenant, dan kompatibel dengan workflow agentic codegen.

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Storefront rendering | Next.js (SSR + ISR) | SEO baik (Req 16), revalidasi cepat (Req 4.5, 5.6, 16.2) |
| Admin dashboard | Next.js (App Router) | Konsistensi tooling dengan storefront |
| Backend platform | **Insforge BaaS** | PostgreSQL + Auth + Storage + Functions + RLS dalam satu platform; auto-generated REST API (PostgREST-style) |
| Database | **Insforge Managed PostgreSQL** | Transaksi ACID, RLS native, schema migration via Insforge |
| API layer (CRUD) | **Insforge auto-generated REST API** (PostgREST) | CRUD + filter/sort/paginate otomatis dari skema tabel; mengurangi kode boilerplate |
| API layer (logic kompleks) | **Insforge Functions** (Deno + TypeScript) | Checkout orchestrator, webhook handler, scheduled jobs |
| Authentication | **Insforge Auth** (JWT RSA + OAuth) | JWT signed RSA, session DB-backed, custom claim `tenant_id`, OAuth providers |
| Object storage | **Insforge Storage** (buckets) | Media tema dan produk (Req 4.6, 4.7) dengan signed URLs |
| Realtime (opsional) | **Insforge Realtime** | Live update Order_Status di admin (nice-to-have) |
| Tenant isolation | **Insforge RLS Policies** | Policy `USING (tenant_id = (auth.jwt()->>'tenant_id')::uuid)` sebagai sumber kebenaran utama |
| Cache & idempotency store | Insforge PostgreSQL (tabel `idempotency_key`) + opsional Redis sebagai cache edge | Konsistensi transaksional dengan operasi DB |
| Scheduled jobs / workers | **Insforge Scheduled Functions** | Webhook processing, email, billing retry, sitemap rebuild, DNS verifier |
| Email transaksional | Provider SMTP API (mis. Amazon SES, Postmark) dipanggil dari Insforge Function | SPF/DKIM custom domain (Req 17.4) |
| TLS Custom Domain | Edge proxy (Caddy / Cloudflare for SaaS / ACM) di luar Insforge | Auto-renew sertifikat per Custom_Domain (Req 15.4) |
| Edge Domain Router | Reverse proxy (Caddy on-demand TLS atau Cloudflare Workers) | Pemetaan host → tenant_id sebelum trafik mencapai Next.js |
| Observability | OpenTelemetry + log Insforge Functions + metrik kustom | Audit, debugging multi-tenant |

**Catatan tentang Insforge**:

- **Skema dan migrasi** dikelola melalui Insforge schema management; DDL PostgreSQL pada section *Data Models* dideploy via migration Insforge.
- **REST API otomatis**: setiap tabel mendapat endpoint CRUD bergaya PostgREST yang menghormati RLS policies. Untuk operasi yang memerlukan transaksi multi-tabel atau logika non-trivial (mis. checkout, webhook handler), digunakan **Insforge Function**.
- **Functions runtime**: Deno (TypeScript native), eksekusi terisolasi (Web Worker), akses penuh ke Insforge SDK (DB, Auth, Storage), variabel lingkungan untuk secret.
- **Self-hosted vs Cloud**: Platform ini dirancang agar dapat berjalan baik pada Insforge Cloud (Deno Subhosting edge) maupun self-hosted via Docker.

Pilihan komponen di luar Insforge (Edge proxy, Email provider, Midtrans, Biteship, SMTP) bersifat eksternal dan ditukar via konfigurasi.

---

## Architecture

### Diagram High-Level

```mermaid
flowchart LR
  subgraph Client
    SC[Storefront Customer]
    MA[Merchant/Staff Admin]
  end

  subgraph Edge
    LB[Load Balancer + TLS Terminator]
    DR[Domain Router / Tenant Resolver<br/>Caddy / Cloudflare for SaaS]
  end

  subgraph App["Next.js App Layer"]
    SF[Storefront Renderer<br/>Next.js SSR/ISR]
    AD[Admin Dashboard<br/>Next.js]
  end

  subgraph Insforge["Insforge BaaS"]
    IFA[Insforge Auth<br/>JWT RSA + OAuth]
    IFD[(Insforge PostgreSQL<br/>+ RLS Policies)]
    IFR[Auto REST API<br/>PostgREST-style]
    IFS[(Insforge Storage)]
    IFF[Insforge Functions<br/>Deno + TypeScript]
    IFRT[Insforge Realtime]
    IFC[Scheduled Functions<br/>Webhook, Email,<br/>Billing, Sitemap, DNS]
  end

  subgraph ThirdParty
    MTS[Midtrans Snap]
    MTR[Midtrans Recurring]
    BSP[Biteship / RajaOngkir]
    SMTP[Email Provider]
    LE[Let's Encrypt / ACM]
  end

  SC --> LB
  MA --> LB
  LB --> DR
  DR -- subdomain/custom domain --> SF
  DR -- admin.platform.com --> AD
  SF --> IFR
  SF --> IFF
  AD --> IFA
  AD --> IFR
  AD --> IFF
  AD --> IFS
  IFR --> IFD
  IFF --> IFD
  IFF --> IFS
  IFF --> MTS
  IFF --> BSP
  IFF --> SMTP
  IFC --> IFD
  IFC --> MTR
  IFC --> SMTP
  IFC --> LE
  MTS -- webhook --> IFF
  BSP -- webhook --> IFF
  IFRT --> AD
```
  AD --> API
  API --> DB
  API --> R
  API --> S3
  API --> Q
  API --> MTS
  API --> BSP
  Q --> W1
  Q --> W2
  Q --> W3
  Q --> W4
  Q --> W5
  W1 -- verify webhook --> MTS
  W1 -- verify webhook --> BSP
  W2 --> SMTP
  W3 --> MTR
  W5 --> LE
  MTS -- webhook --> API
  BSP -- webhook --> API
```

> **Catatan**: blok lama di atas dipertahankan sebagai referensi historis sebelum migrasi ke Insforge; arsitektur aktual mengikuti diagram Insforge sebelumnya. Komponen `API`, `Queue`, `Workers` digantikan oleh kombinasi **Insforge auto REST API + Insforge Functions + Scheduled Functions**, sedangkan `DB`, `Redis`, `S3` digantikan oleh **Insforge PostgreSQL + Insforge Storage** (idempotency dan rate limiter berbasis tabel PostgreSQL atau Redis edge opsional).

### Pemisahan Tanggung Jawab

- **Edge & Domain Router** (di luar Insforge): terminasi TLS (termasuk Custom_Domain), normalisasi host header, dan pemetaan host → `tenant_id`. Router ini adalah **titik resolusi tenant tunggal** untuk trafik storefront publik. Implementasi via Caddy on-demand TLS atau Cloudflare for SaaS.
- **Storefront Renderer (Next.js)**: rendering halaman publik dengan SSR/ISR. Selalu beroperasi dalam konteks satu tenant, ditentukan oleh host. Memanggil Insforge auto REST API (untuk read katalog) dan Insforge Functions (untuk add-to-cart, checkout). Tidak pernah menerima `tenant_id` dari query string/body Customer.
- **Admin Dashboard (Next.js)**: aplikasi terautentikasi via Insforge Auth. Setelah login, JWT Insforge memuat custom claim `tenant_id` aktif (di-set saat user memilih tenant dari membership). Setiap request ke Insforge auto REST API otomatis di-RLS-filter berdasarkan claim tersebut.
- **Insforge Auto REST API (PostgREST-style)**: melayani CRUD sederhana untuk entitas read-heavy (Product, Category, Theme_Settings, Customer profile, Address, Order list/detail) yang sepenuhnya patuh RLS.
- **Insforge Functions** (Deno + TypeScript): menampung logika multi-tabel transaksional yang tidak cukup dengan CRUD, antara lain:
  - `signup-merchant` — registrasi tenant + Owner + subscription Free + theme default (Flow 1).
  - `checkout` — orchestrator atomik (reserve inventory + create order + initiate Snap, Flow 2).
  - `webhook-midtrans-transaction` — verifikasi signature + idempotency + transisi Order_Status (Flow 3).
  - `webhook-midtrans-recurring` — billing event handler.
  - `webhook-shipping` — verifikasi + pemetaan event kurir → Order_Status (Flow 4).
  - `transition-order` — endpoint admin untuk pack/ship/cancel/refund.
  - `apply-voucher`, `merge-cart`, `quote-shipping` — operasi pure/komputasional di server.
- **Insforge Scheduled Functions** (cron): pekerjaan terjadwal yang dahulu di-handle worker:
  - `expire-pending-orders` — Order `pending_payment` lewat 24 jam → `cancelled` + restock (Req 11.7).
  - `billing-due` — siklus tagihan harian (Flow 5).
  - `dns-verify` — verifikasi DNS Custom_Domain (Flow 6).
  - `tls-renew` — pembaruan sertifikat 30 hari sebelum expiry.
  - `rebuild-sitemap` — rebuild `sitemap.xml` per tenant (Req 16.2).
  - `email-retry` — retry email transaksional yang gagal sementara (Req 17.5).
  - `analytics-aggregate` — refresh metrik dashboard (Req 18.5).
  - `customer-hard-delete` — hard-delete Customer ≥ 30 hari setelah request (Req 21.5).
- **Insforge Storage**: menyimpan media tema, gambar produk, invoice PDF; akses via signed URL singkat.
- **Insforge Realtime** (opsional MVP): channel `tenant:{id}:orders` untuk live update Order_Status di admin.

### Mode Permintaan

1. **Permintaan storefront publik** (anonim atau Customer) — diresolusi tenant berdasarkan host oleh Edge router; JWT (Customer) berisi claim `tenant_id` dan `customer_id`. RLS Insforge memfilter setiap query.
2. **Permintaan admin tenant** — JWT staff berisi claim `tenant_id` (tenant aktif yang dipilih) dan `role`. Custom claim divalidasi terhadap `user_membership` saat issue/refresh token.
3. **Permintaan platform/superadmin** — JWT khusus dengan claim `is_platform_admin = true`; RLS policy menyediakan jalur akses ini secara eksplisit untuk operasi platform-level.
4. **Permintaan webhook** — masuk ke Insforge Function publik tanpa Auth, signature diverifikasi di dalam Function sebelum payload diterima ke pipeline pemrosesan.

---

## Components and Interfaces

### 1. Tenant Resolver & Auth Middleware

**Tanggung jawab**:

- Mengubah `Host` header menjadi `tenant_id` (untuk storefront publik).
- Memvalidasi JWT Insforge dan menarik claim `tenant_id`, `actor_id`, `role` (untuk admin & customer).
- Menyusun `RequestContext` immutable yang melekat pada request lifecycle Next.js dan diteruskan ke setiap pemanggilan ke Insforge.

**Interface (TypeScript-style)**:

```ts
interface RequestContext {
  readonly tenantId: TenantId;          // wajib untuk semua endpoint domain
  readonly actor:
    | { kind: 'customer'; customerId: CustomerId }
    | { kind: 'staff';    userId: UserId; role: 'owner'|'admin'|'staff' }
    | { kind: 'anonymous' }
    | { kind: 'system'; reason: string };
  readonly correlationId: string;
  readonly ipAddress: string;
  readonly insforgeJwt: string;          // diteruskan ke Insforge SDK
}
```

**Aturan**:

- Storefront router (Edge) membentuk `RequestContext` dari host. Jika host tidak dikenal → 404.
- Admin/Storefront Next.js memanggil Insforge Auth untuk verifikasi JWT; custom claim `tenant_id` di-set saat user login + memilih tenant aktif dari list membership-nya. Bila tidak ada membership pada `tenantId` → 403 + Audit_Log (Req 2.3).
- Insforge Function publik (webhook) tidak melalui middleware ini; lihat komponen Webhook Receiver.

### 2. Insforge SDK Wrapper & Tenant-Scoped Access

Karena Insforge auto REST API sudah memfilter via RLS, **sumber kebenaran utama isolasi adalah RLS policy di PostgreSQL** (lihat *Tenant Isolation Strategy*). Sebagai defense-in-depth, kode aplikasi membungkus client SDK dengan helper berikut:

- `tenantClient(ctx: RequestContext)` — mengembalikan instance Insforge SDK yang sudah di-bind dengan JWT `ctx.insforgeJwt`. Setiap call REST API otomatis menyertakan filter `tenant_id = ctx.tenantId` pada query string PostgREST untuk mencegah bug RLS membocorkan baris lintas tenant secara diam-diam.
- `assertSameTenant(rowTenantId, ctx)` — guard utility dipanggil setelah setiap fetch single-row; lempar `TenantMismatchError` + tulis Audit_Log bila tidak cocok.
- Insforge Function dieksekusi dengan service role JWT terbatas; setiap Function wajib mem-parse JWT user dari header `Authorization`, mengekstrak `tenant_id`, dan menjalankan seluruh DB operation dengan `SET LOCAL app.current_tenant = $tenantId` agar RLS aktif.

Dengan demikian:

- **Lapisan SDK** menjamin filter eksplisit (mudah di-static-analyze).
- **Lapisan RLS** menjamin filter terjadi di server walau SDK lalai.
- Setiap mismatch → Audit_Log (Req 2.3).

**Catatan implementasi**: PostgreSQL Row-Level Security (RLS) dapat diaktifkan sebagai *defense-in-depth* dengan `SET app.current_tenant = $tenantId` per koneksi/transaksi, tetapi filter eksplisit pada query tetap menjadi sumber kebenaran utama supaya bug mudah dideteksi pada testing dan static analysis.

### 3. Service Modules

API Service dipecah menjadi modul-modul domain. Setiap modul mengekspos service class dengan kontrak yang stabil:

- `MerchantOnboardingService` — registrasi tenant, verifikasi email, lockout (Req 1).
- `TenantService` — soft-delete + jadwal hard-delete 30 hari (Req 2.5).
- `MembershipService` — undang/terima staff, pemindahan kepemilikan, kuota staff (Req 3).
- `ThemeService` — pilih template, edit Theme_Settings, preview, publish, riwayat versi (Req 4).
- `CatalogService` — Product, Variant, image, kategori, terjemahan (Req 5, 7).
- `InventoryService` — adjust stok, reserve/release, backorder (Req 6).
- `CartService` — anonymous & authenticated cart, merge on login, validasi stok (Req 8).
- `VoucherService` — validasi & application, increment/decrement counter (Req 9).
- `ShippingService` — quote rate, create resi, terima webhook (Req 10).
- `CheckoutService` — orkestrator atomik checkout (Req 11).
- `PaymentService` — Midtrans Snap initiation + webhook handler (Req 12).
- `OrderService` — daftar/filter/ekspor, transisi Order_Status (Req 13).
- `CustomerAccountService` — registrasi customer per-tenant, reset password (Req 14).
- `DomainService` — Custom_Domain, verifikasi DNS, status (Req 15).
- `SeoService` — generator sitemap, robots, meta tag (Req 16).
- `EmailService` — kirim email transaksional + retry + history (Req 17).
- `AnalyticsService` — agregasi metrik per-tenant (Req 18).
- `SubscriptionService` — paket, kuota, perubahan paket (Req 19).
- `BillingService` — siklus billing recurring, invoice PDF (Req 20).
- `SecurityService` — rate limit, audit log writer (Req 21).

### 4. Webhook Receiver

Komponen kritikal terpisah, menangani:

- `POST /webhooks/midtrans/transaction` — payload Snap & Recurring.
- `POST /webhooks/shipping/biteship` — update status pengiriman.
- `POST /webhooks/midtrans/recurring` — billing platform.

**Alur generik**:

1. Verifikasi signature (Req 12.2). Bila gagal → 401 + `Audit_Log` (Req 12.3).
2. Cek **idempotency** via Redis: `webhook:{provider}:{event_id}`. Bila sudah ada hasil sukses → balas 200 dengan hasil tersimpan (Req 22.4, 22.10).
3. Persist payload mentah + status `received` ke tabel `webhook_event` (Req 12.7).
4. Enqueue ke queue untuk pemrosesan oleh Webhook Worker.
5. Worker memproses dengan transaksi DB; menyimpan hasil ke idempotency store dengan TTL panjang (≥ 30 hari).

### 5. Order State Machine

Diimplementasikan sebagai modul pure: `transition(currentStatus, event) → newStatus | InvalidTransition`. Modul ini tidak menyentuh DB; ia menjadi target alami untuk PBT.

```mermaid
stateDiagram-v2
  [*] --> pending_payment
  pending_payment --> paid: payment_settlement
  pending_payment --> cancelled: payment_failed_or_expired_or_user_cancel
  paid --> packed: merchant_pack
  paid --> cancelled: merchant_cancel
  paid --> refunded: refund_completed
  packed --> shipped: resi_created
  packed --> refunded: refund_completed
  shipped --> delivered: shipping_webhook_delivered
  shipped --> refunded: refund_completed
  delivered --> refunded: refund_completed
```

Setiap transisi yang melibatkan side-effect (kembalikan stok, decrement voucher counter, kirim email) dieksekusi dalam **transaksi DB yang sama** dengan UPDATE status (Req 6.2, 6.4, 9.6, 9.7, 12.5, 12.6).

### 6. Payment Adapter (Midtrans Snap)

- `createSnapTransaction(order)` → token + redirect URL.
- `verifySignature(payload, signature)` → boolean (sesuai dokumentasi Midtrans: SHA-512 dari `order_id + status_code + gross_amount + server_key`).
- `mapStatus(midtransStatus) → PaymentStatus` (deterministik, pure function — kandidat PBT).
- Refund: `refund(order, amount, reason)`.

### 7. Shipping Adapter (Biteship/RajaOngkir)

Antarmuka tunggal:

```ts
interface ShippingAdapter {
  quote(req: { origin, destination, totalWeightGram, courierCodes? }): Promise<ShippingRate[]>;
  createWaybill(req: { order, courierCode, service }): Promise<{ waybillNumber, trackingUrl }>;
  parseWebhook(payload, signature): { orderId, status: 'in_transit'|'delivered'|'returned'|... } | InvalidSignature;
}
```

Implementasi konkret untuk Biteship dan RajaOngkir dapat ditukar via konfigurasi tenant atau platform.

### 8. Custom Domain Provisioner

- DNS Verifier worker memeriksa CNAME/A record (Req 15.3) dengan polling backoff sampai 7 hari (Req 15.5).
- TLS Provisioner: setelah domain aktif, request sertifikat ke Let's Encrypt (HTTP-01 atau DNS-01) atau provider managed (ACM). Penjadwalan renew 30 hari sebelum expiry.
- Domain Router memuat mapping `host → tenant_id` dari DB melalui cache Redis dengan TTL pendek + invalidasi event-driven.

### 9. Audit Log Writer

Append-only writer. Setiap pemanggil cukup memanggil `audit.write({ tenantId, actor, action, resourceType, resourceId, before, after, metadata })`. Implementasi menulis ke tabel `audit_log` (partisi bulanan untuk skala). Wajib dipanggil oleh:

- Setiap operasi tulis sensitif (Req 2.6).
- Setiap penolakan akses lintas tenant (Req 2.3).
- Setiap signature webhook gagal (Req 12.3).
- Setiap akses ke billing/API key (Req 21.6).

---

## Data Models

Semua tabel domain mempunyai kolom wajib: `id` (UUID v4 acak — Req 2.4), `tenant_id` (UUID, NOT NULL untuk tabel domain), `created_at`, `updated_at`. Kolom `tenant_id` **immutable** setelah INSERT (ditegakkan via trigger atau check pada repository — Req 2.1).

Daftar berikut menampilkan entitas utama, relasi, dan indeks penting. Detail kolom non-esensial diabaikan demi keringkasan.

### 9.1 Tenant & Identity

```mermaid
erDiagram
  TENANT ||--o{ USER_MEMBERSHIP : has
  TENANT ||--|| SUBSCRIPTION : has
  TENANT ||--o{ CUSTOM_DOMAIN : has
  USER ||--o{ USER_MEMBERSHIP : in
  TENANT {
    uuid id PK
    string subdomain "unique"
    string name
    string status "active|scheduled_delete|deleted"
    timestamptz scheduled_delete_at
  }
  USER {
    uuid id PK
    string email "unique platform-wide for staff"
    string password_hash
    bool email_verified
    int failed_login_count
    timestamptz locked_until
  }
  USER_MEMBERSHIP {
    uuid id PK
    uuid tenant_id FK
    uuid user_id FK
    string role "owner|admin|staff"
    string status "active|invited|removed"
    timestamptz invited_until
  }
  CUSTOM_DOMAIN {
    uuid id PK
    uuid tenant_id FK
    string host "unique"
    string status "pending_dns|active|failed"
    timestamptz dns_verified_at
    timestamptz tls_expires_at
  }
  SUBSCRIPTION {
    uuid id PK
    uuid tenant_id FK "unique"
    string plan "free|basic|pro|business"
    string status "active|cancelled|past_due"
    date current_period_start
    date current_period_end
    string midtrans_subscription_id
  }
```

**Indeks penting**:

- `tenant.subdomain` UNIQUE (Req 1.2).
- `custom_domain.host` UNIQUE GLOBAL (Req 15.6).
- `user_membership(tenant_id, user_id)` UNIQUE (mencegah dobel membership).
- Constraint partial: tepat satu Owner aktif per tenant: `UNIQUE (tenant_id) WHERE role = 'owner' AND status = 'active'` (Req 3.4).

### 9.2 Catalog

```mermaid
erDiagram
  PRODUCT ||--o{ VARIANT : has
  PRODUCT ||--o{ PRODUCT_IMAGE : has
  PRODUCT ||--o{ PRODUCT_TRANSLATION : has
  CATEGORY ||--o{ PRODUCT : groups
  PRODUCT {
    uuid id PK
    uuid tenant_id FK
    uuid category_id FK
    string slug
    string status "draft|published"
    string default_locale
    timestamptz published_at
  }
  VARIANT {
    uuid id PK
    uuid tenant_id FK
    uuid product_id FK
    string sku
    int price_idr
    bool backorder_enabled
  }
  PRODUCT_IMAGE {
    uuid id PK
    uuid tenant_id FK
    uuid product_id FK
    int order_index
    string s3_key
  }
  PRODUCT_TRANSLATION {
    uuid id PK
    uuid tenant_id FK
    uuid product_id FK
    string locale "id|en"
    string title
    text description
  }
  CATEGORY {
    uuid id PK
    uuid tenant_id FK
    string slug
  }
```

**Indeks penting**:

- `variant.sku` UNIQUE per `(tenant_id, sku)` (Req 5.2).
- `product.slug` UNIQUE per `(tenant_id, slug)` (untuk SEO Req 16.5).
- Check: `variant.price_idr > 0` (Req 5.4).
- Check: jumlah Variant per Product ≤ 100 (ditegakkan di service + check via trigger opsional — Req 5.3).

### 9.3 Inventory

```mermaid
erDiagram
  VARIANT ||--|| INVENTORY : has
  INVENTORY {
    uuid id PK
    uuid tenant_id FK
    uuid variant_id FK "unique per tenant"
    int quantity
    int low_stock_threshold
  }
  INVENTORY_MOVEMENT {
    uuid id PK
    uuid tenant_id FK
    uuid variant_id FK
    int delta
    string reason "checkout|cancel_restock|manual_adjust|backorder"
    uuid order_id "nullable"
    uuid actor_user_id "nullable"
    timestamptz created_at
  }
```

**Indeks penting**:

- `inventory(tenant_id, variant_id)` UNIQUE.
- Check: `quantity >= 0` KECUALI ada flag yang merepresentasikan backorder (di sini quantity tetap ≥ 0; backorder dilacak pada Order_Item, bukan dengan quantity negatif) (Req 22.2, Req 6.6).
- `inventory_movement(tenant_id, variant_id, created_at)` index untuk audit (Req 6.5).

### 9.4 Cart & Voucher

```mermaid
erDiagram
  CART ||--o{ CART_ITEM : has
  VOUCHER {
    uuid id PK
    uuid tenant_id FK
    string code
    string discount_type "percent|nominal"
    int discount_value
    int min_purchase_idr
    int max_discount_idr "nullable, percent only"
    timestamptz starts_at
    timestamptz ends_at
    int usage_limit
    int usage_count
  }
  CART {
    uuid id PK
    uuid tenant_id FK
    uuid customer_id "nullable"
    string anonymous_token "nullable"
    uuid voucher_id "nullable"
    timestamptz last_activity_at
  }
  CART_ITEM {
    uuid id PK
    uuid tenant_id FK
    uuid cart_id FK
    uuid variant_id FK
    int quantity
  }
```

**Indeks penting**:

- `voucher.code` UNIQUE per `(tenant_id, code)` (Req 9.1).
- `cart.anonymous_token` UNIQUE per `(tenant_id, anonymous_token)` saat tidak null.
- Check: `cart_item.quantity > 0`.
- Limit 50 items/cart ditegakkan di service (Req 8.7).

### 9.5 Order & Payment

```mermaid
erDiagram
  ORDER ||--o{ ORDER_ITEM : has
  ORDER ||--o{ ORDER_STATUS_HISTORY : has
  ORDER ||--|| SHIPPING_INFO : has
  ORDER ||--o{ PAYMENT : has
  ORDER {
    uuid id PK
    uuid tenant_id FK
    uuid customer_id FK
    string status "pending_payment|paid|packed|shipped|delivered|cancelled|refunded"
    int subtotal_idr
    int voucher_discount_idr
    int shipping_cost_idr
    int total_idr
    uuid voucher_id "nullable"
    string idempotency_key "nullable"
    timestamptz idempotency_expires_at
    timestamptz payment_expires_at
  }
  ORDER_ITEM {
    uuid id PK
    uuid tenant_id FK
    uuid order_id FK
    uuid variant_id FK
    int quantity
    int unit_price_idr "snapshot harga saat checkout"
    bool backordered
  }
  ORDER_STATUS_HISTORY {
    uuid id PK
    uuid tenant_id FK
    uuid order_id FK
    string from_status
    string to_status
    string event
    timestamptz created_at
  }
  SHIPPING_INFO {
    uuid id PK
    uuid tenant_id FK
    uuid order_id FK
    string courier_code
    string service
    int shipping_cost_idr
    string address_json
    string waybill_number "nullable"
    string tracking_url "nullable"
  }
  PAYMENT {
    uuid id PK
    uuid tenant_id FK
    uuid order_id FK
    string provider "midtrans"
    string midtrans_transaction_id "nullable, unique when set"
    string status "pending|settlement|expire|cancel|deny|failure|refund"
    int amount_idr
    json raw_payload "snapshot terakhir"
  }
```

**Indeks penting**:

- `order(tenant_id, idempotency_key)` UNIQUE WHERE `idempotency_key IS NOT NULL` (Req 11.3, 22.5).
- `order(tenant_id, status, created_at DESC)` untuk listing & filter (Req 13.5).
- `payment(midtrans_transaction_id)` UNIQUE WHERE NOT NULL (Req 12.7).
- Check: `total_idr = subtotal_idr - voucher_discount_idr + shipping_cost_idr` (Req 22.6).
- Check: `voucher_discount_idr >= 0`, `shipping_cost_idr >= 0`, `total_idr >= 0`.

### 9.6 Customer & Address (Storefront)

```mermaid
erDiagram
  CUSTOMER ||--o{ ADDRESS : has
  CUSTOMER {
    uuid id PK
    uuid tenant_id FK
    string email
    string password_hash
    bool email_verified
  }
  ADDRESS {
    uuid id PK
    uuid tenant_id FK
    uuid customer_id FK
    bool is_primary
    string province
    string city
    string district
    string postal_code
    string recipient
    string phone
  }
```

**Indeks penting**:

- `customer(tenant_id, email)` UNIQUE (Req 14.1, 14.2).
- Partial unique: `address(customer_id) WHERE is_primary = true` (satu alamat utama per customer).

### 9.7 Theme & Template

```mermaid
erDiagram
  TEMPLATE {
    uuid id PK
    string name
    string version
    json default_settings
  }
  THEME_SETTINGS ||--o{ THEME_SETTINGS_VERSION : has
  THEME_SETTINGS {
    uuid id PK
    uuid tenant_id FK "unique"
    uuid template_id FK
    json published_settings
    json draft_settings
    timestamptz published_at
  }
  THEME_SETTINGS_VERSION {
    uuid id PK
    uuid tenant_id FK
    uuid theme_settings_id FK
    int version_number
    json settings_snapshot
    timestamptz created_at
  }
```

**Indeks penting**:

- `theme_settings.tenant_id` UNIQUE (satu setting aktif per tenant).
- Service membatasi jumlah `theme_settings_version` ≤ 10 per tenant (Req 4.8) dengan menghapus yang terlama.

### 9.8 Webhook & Audit

```mermaid
erDiagram
  WEBHOOK_EVENT {
    uuid id PK
    string provider "midtrans|biteship"
    string external_event_id "unique"
    string signature_status "verified|invalid"
    json raw_payload
    string processing_status "received|processed|failed"
    timestamptz received_at
    timestamptz processed_at
  }
  AUDIT_LOG {
    uuid id PK
    uuid tenant_id "nullable for platform-level"
    string actor_kind "user|customer|system|anonymous"
    uuid actor_id "nullable"
    string action
    string resource_type
    uuid resource_id "nullable"
    json before
    json after
    string ip_address
    timestamptz created_at
  }
```

**Indeks penting**:

- `webhook_event.external_event_id` UNIQUE (Req 22.4, 22.10).
- `audit_log(tenant_id, created_at DESC)` index per partisi bulanan.

### 9.9 Subscription Billing & Invoice

```mermaid
erDiagram
  PLAN {
    string code PK "free|basic|pro|business"
    int price_idr
    json quota_json
  }
  INVOICE {
    uuid id PK
    uuid tenant_id FK
    uuid subscription_id FK
    int amount_idr
    string status "pending|paid|failed|void"
    string midtrans_transaction_id "nullable, unique when set"
    date period_start
    date period_end
    string pdf_s3_key
  }
  BILLING_ATTEMPT {
    uuid id PK
    uuid tenant_id FK
    uuid invoice_id FK
    int attempt_number
    string result "success|failed"
    string failure_reason
    timestamptz attempted_at
  }
```

**Indeks penting**:

- `invoice(tenant_id, period_start, period_end)` UNIQUE.
- `invoice.midtrans_transaction_id` UNIQUE WHERE NOT NULL.

### 9.10 Schema Management & Sample RLS Policies (Insforge)

Skema seluruh tabel domain dideploy melalui **Insforge schema management** (migrasi). Setiap migrasi mencakup: DDL tabel, FK komposit dengan `tenant_id`, CHECK constraint, trigger immutability `tenant_id`, dan RLS policy.

Pola RLS policy yang konsisten diterapkan ke seluruh tabel domain:

```sql
-- Aktifkan RLS pada tabel
ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;

-- Policy 1: Akses staff/admin dashboard via JWT claim tenant_id
CREATE POLICY tenant_isolation_admin ON <table>
  FOR ALL
  TO authenticated
  USING (
    tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    AND (auth.jwt() ->> 'actor_kind') = 'staff'
  )
  WITH CHECK (
    tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
  );

-- Policy 2: Akses Customer storefront (terbatas pada tabel yang diakses Customer)
CREATE POLICY tenant_isolation_customer ON <table>
  FOR SELECT
  TO authenticated
  USING (
    tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
    AND (auth.jwt() ->> 'actor_kind') = 'customer'
    AND <kondisi-spesifik-tabel>  -- mis. status='published' untuk product
  );

-- Policy 3: Storefront publik (anonim) — read-only untuk produk/kategori dipublikasikan
CREATE POLICY storefront_public_read ON product
  FOR SELECT
  TO anon
  USING (
    status = 'published'
    AND tenant_id = current_setting('app.storefront_tenant', true)::uuid
  );

-- Policy 4: Service role untuk Insforge Function (tetap perlu set app.current_tenant)
CREATE POLICY service_role_scoped ON <table>
  FOR ALL
  TO service_role
  USING (
    tenant_id = current_setting('app.current_tenant', true)::uuid
  )
  WITH CHECK (
    tenant_id = current_setting('app.current_tenant', true)::uuid
  );
```

**Kebijakan khusus per tabel**:

- `product`, `category`: Customer dan anon dapat SELECT bila `status = 'published'`.
- `order`: Customer hanya dapat SELECT Order miliknya sendiri (`customer_id = (auth.jwt() ->> 'customer_id')::uuid`).
- `cart`, `cart_item`: anon dapat akses lewat token; Customer terautentikasi mengakses milik sendiri.
- `audit_log`: hanya role `owner`/`admin` yang dapat SELECT untuk tenant aktif; tidak ada UPDATE/DELETE bagi user (append-only via Function dengan service role).
- `subscription`, `invoice`, `billing_attempt`, `custom_domain`: hanya role `owner`/`admin` (Req 3.6).
- `user_membership`: hanya role `owner`/`admin` yang dapat memodifikasi.
- Tabel platform-level (`plan`): readable oleh semua authenticated user; modifikasi hanya oleh platform admin (`is_platform_admin = true`).

**Trigger immutability `tenant_id`** (diaplikasikan ke seluruh tabel domain):

```sql
CREATE OR REPLACE FUNCTION assert_tenant_id_immutable()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'tenant_id is immutable';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_<table>_tenant_immutable
  BEFORE UPDATE ON <table>
  FOR EACH ROW
  EXECUTE FUNCTION assert_tenant_id_immutable();
```

---

## Tenant Isolation Strategy

Strategi isolasi tenant adalah lapisan paling kritikal pada arsitektur ini. Pada arsitektur Insforge, **RLS policy menjadi sumber kebenaran utama**. Empat lapisan pertahanan, tersusun dari paling dekat ke I/O:

### Lapisan 1 — Resolusi Tenant Tunggal di Edge

- Storefront: tenant ditentukan **hanya** dari `Host` header (subdomain platform atau Custom_Domain) oleh Edge proxy/Domain Router. Tidak pernah dari query string, body, atau cookie.
- Admin/Customer: tenant ditarik dari **custom claim `tenant_id` di JWT Insforge**. Claim ini di-set saat login + memilih tenant aktif, dan **divalidasi** terhadap `user_membership` saat token diterbitkan/diperbarui. Tidak ada cara client mengubah claim tanpa melewati Auth flow.
- `RequestContext` dibuat satu kali di middleware Next.js, immutable, dan diteruskan via AsyncLocalStorage.

### Lapisan 2 — RLS Policies Insforge sebagai Sumber Kebenaran

Setiap tabel domain (Product, Variant, Inventory, Order, Customer, Voucher, Theme_Settings, Audit_Log, dll) memiliki RLS policy yang aktif. Policy umum:

```sql
-- Contoh policy untuk tabel `product`
ALTER TABLE product ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_select ON product
  FOR SELECT
  USING (tenant_id = (auth.jwt() ->> 'tenant_id')::uuid);

CREATE POLICY tenant_isolation_modify ON product
  FOR ALL
  USING (tenant_id = (auth.jwt() ->> 'tenant_id')::uuid)
  WITH CHECK (tenant_id = (auth.jwt() ->> 'tenant_id')::uuid);

-- Storefront publik: read-only akses ke produk yang dipublikasikan saja
CREATE POLICY storefront_published_read ON product
  FOR SELECT
  USING (
    status = 'published'
    AND tenant_id = (current_setting('app.storefront_tenant', true))::uuid
  );
```

Pola yang sama diterapkan ke semua tabel domain (lihat sub-bagian *Data Models* untuk daftar lengkap dan section *Sample RLS Policies*). Insforge auto REST API menjalankan setiap query dengan JWT user, sehingga RLS aktif tanpa kode tambahan.

### Lapisan 3 — SDK Wrapper & Filter Eksplisit (Defense-in-Depth)

- Helper `tenantClient(ctx)` selalu menambahkan filter `tenant_id=eq.{ctx.tenantId}` pada query string PostgREST. Ini redundant dengan RLS, namun mencegah bug RLS misconfiguration menjadi bocor diam-diam.
- Setiap fetch single-row dilanjutkan dengan `assertSameTenant(row.tenant_id, ctx)`; mismatch → `TenantMismatchError` + Audit_Log.
- Insforge Function memanggil `SET LOCAL app.current_tenant = $tenantId` di awal transaksi sebelum query DB; ini memungkinkan policy "service role" yang tetap memerlukan tenant_id eksplisit.
- Foreign key komposit `(tenant_id, parent_id)` mencegah cross-tenant FK pada level skema.
- Trigger `BEFORE UPDATE` menolak perubahan kolom `tenant_id` (immutable, Req 2.1).

### Lapisan 4 — Audit & Monitoring

- Setiap `TenantMismatchError` dicatat ke `audit_log` dengan `actor`, `resource`, dan `attempted_tenant_id` (Req 2.3).
- Metrik `tenant_mismatch_total` di-emit dari Insforge Functions; alarm dipasang bila threshold > 0 dalam 5 menit.
- RLS policy violations otomatis dicatat di Insforge audit stream (built-in observability).

---

## Critical Flows

### Flow 1 — Registrasi Merchant (Req 1)

```mermaid
sequenceDiagram
  autonumber
  participant U as Calon Merchant
  participant API as API Service
  participant DB as PostgreSQL
  participant EQ as Email Worker
  participant SMTP as Email Provider

  U->>API: POST /signup {email, password, store_name, subdomain}
  API->>API: Validasi format subdomain (Req 1.3)
  API->>DB: BEGIN
  API->>DB: SELECT tenant WHERE subdomain=? FOR UPDATE
  alt subdomain ada
    API->>DB: ROLLBACK
    API-->>U: 409 subdomain_taken (Req 1.2)
  else
    API->>DB: INSERT tenant
    API->>DB: INSERT user (password = bcrypt) (Req 1.6)
    API->>DB: INSERT user_membership (role=owner, status=active)
    API->>DB: INSERT subscription (plan=free, active)
    API->>DB: INSERT theme_settings (default template)
    API->>DB: INSERT verification_token
    API->>DB: COMMIT
    API->>EQ: enqueue verify_email
    EQ->>SMTP: send (≤60s) (Req 1.4)
    API-->>U: 201 + sesi terbatas (Req 1.5)
  end
```

Semua INSERT berada dalam **satu transaksi** sehingga tenant tidak bisa setengah-setengah ada.

### Flow 2 — Checkout & Payment Initiation (Req 11, 12, 22.5)

```mermaid
sequenceDiagram
  autonumber
  participant C as Customer
  participant API as Checkout Service
  participant DB as PostgreSQL
  participant R as Redis
  participant MTS as Midtrans Snap

  C->>API: POST /checkout {cart, address, courier, voucher?, Idempotency-Key?}
  API->>R: SETNX idempotency:{tenant}:{key} TTL 24h
  alt key sudah ada (Req 22.5)
    R-->>API: existing order_id
    API-->>C: 200 reuse {order_id, snap_token}
  else
    API->>DB: BEGIN
    API->>DB: SELECT variant, inventory FOR UPDATE
    alt stok cukup
      API->>DB: UPDATE inventory SET qty = qty - n
      API->>DB: INSERT order (status=pending_payment, idempotency_key)
      API->>DB: INSERT order_item (snapshot price)
      API->>DB: INSERT shipping_info (cost beku, Req 10.4)
      API->>DB: COMMIT
      API->>MTS: create snap transaction
      alt sukses
        API->>DB: UPDATE order set midtrans_transaction_id, payment_expires_at = now()+24h
        API->>R: SET idempotency mapping order_id
        API-->>C: 200 {snap_token}
      else gagal
        API->>DB: BEGIN
        API->>DB: UPDATE order set status=cancelled
        API->>DB: UPDATE inventory SET qty = qty + n
        API->>DB: COMMIT (Req 11.5)
        API-->>C: 502 payment_init_failed
      end
    else stok kurang
      API->>DB: ROLLBACK (Req 6.3)
      API-->>C: 409 insufficient_stock
    end
  end
```

Catatan idempotency: kunci di Redis berfungsi sebagai *fast path*; sumber kebenaran tetap `UNIQUE (tenant_id, idempotency_key)` di tabel `order` untuk menahan race.

### Flow 3 — Webhook Midtrans (Req 12.2–12.7, 22.4)

```mermaid
sequenceDiagram
  autonumber
  participant MTS as Midtrans
  participant API as Webhook Endpoint
  participant DB as PostgreSQL
  participant R as Redis
  participant W as Webhook Worker
  participant EQ as Email Worker

  MTS->>API: POST /webhooks/midtrans
  API->>API: verifySignature(payload) (Req 12.2)
  alt invalid
    API->>DB: INSERT audit_log (signature_failed) (Req 12.3)
    API-->>MTS: 401
  else valid
    API->>R: SETNX webhook:midtrans:{transaction_id} TTL 30d
    alt sudah pernah diproses
      R-->>API: existing result
      API-->>MTS: 200 (Req 22.4)
    else pertama kali
      API->>DB: INSERT webhook_event (raw_payload)
      API->>EQ: enqueue process_webhook
      API-->>MTS: 200 accepted
      W->>DB: BEGIN
      W->>DB: SELECT order FOR UPDATE
      alt status=settlement & order=pending_payment
        W->>DB: UPDATE order set status=paid
        W->>DB: INSERT order_status_history
        W->>DB: UPDATE voucher set usage_count = usage_count + 1 (Req 9.6)
        W->>DB: COMMIT
        W->>EQ: enqueue email payment_confirmed (Req 12.5, 17.1)
      else status=expire/cancel/deny/failure & order=pending_payment
        W->>DB: UPDATE order set status=cancelled
        W->>DB: UPDATE inventory SET qty = qty + n (Req 12.6, 22.3)
        W->>DB: COMMIT
      else
        W->>DB: COMMIT (no-op untuk transisi tidak valid, Req 22.9)
      end
      W->>R: SET webhook result
    end
  end
```

### Flow 4 — Webhook Shipping (Req 10.7, 22.10)

Pola identik dengan Webhook Midtrans:

1. Verifikasi signature provider (jika tersedia).
2. Idempotency check via `webhook_event.external_event_id`.
3. Worker memetakan event provider → Order_Status (`shipped` ketika in_transit pertama kali, `delivered` ketika delivered) sesuai state machine. Transisi tidak valid → no-op + audit log.

### Flow 5 — Billing Recurring (Req 20)

```mermaid
sequenceDiagram
  autonumber
  participant SCH as Scheduler (cron harian)
  participant BW as Billing Worker
  participant DB as PostgreSQL
  participant MTR as Midtrans Recurring
  participant EQ as Email Worker

  SCH->>BW: trigger due_subscriptions (period_end <= today)
  loop tiap subscription due
    BW->>DB: BEGIN
    BW->>DB: INSERT invoice (status=pending)
    BW->>DB: COMMIT
    BW->>MTR: charge token
    alt sukses
      BW->>DB: UPDATE invoice status=paid, subscription period_end += 1 month (Req 20.3)
      BW->>EQ: receipt email
    else gagal & masih ada retry
      BW->>DB: INSERT billing_attempt (failed)
      BW->>EQ: failure email (Req 20.4)
    else gagal final
      BW->>DB: UPDATE subscription plan=free, status=past_due (Req 20.5)
      BW->>EQ: downgrade email
    end
  end
```

Idempotency invoice: `UNIQUE (tenant_id, period_start, period_end)` mencegah dobel invoice ketika scheduler dijalankan ulang.

### Flow 6 — Custom Domain Provisioning + TLS (Req 15)

```mermaid
sequenceDiagram
  autonumber
  participant M as Merchant
  participant API as Domain Service
  participant DB as PostgreSQL
  participant DV as DNS Verifier
  participant TP as TLS Provisioner
  participant LE as Let's Encrypt
  participant DR as Domain Router Cache

  M->>API: POST /custom-domains {host}
  API->>DB: INSERT custom_domain (status=pending_dns) UNIQUE host (Req 15.6)
  API-->>M: instruksi CNAME (Req 15.2)
  loop tiap 5 menit, sampai 7 hari
    DV->>DV: resolve DNS host
    alt cocok
      DV->>DB: UPDATE status=active, dns_verified_at=now (Req 15.3)
      DV->>TP: enqueue issue_tls
      TP->>LE: ACME order
      LE-->>TP: cert
      TP->>DB: UPDATE tls_expires_at
      TP->>DR: invalidate host cache
      break
    else belum
      DV->>DV: backoff
    end
  end
  alt 7 hari habis
    DV->>DB: UPDATE status=failed (Req 15.5)
    DV->>EQ: email gagal verifikasi
  end
```

TLS auto-renew dijalankan oleh worker terjadwal yang memilih sertifikat dengan `tls_expires_at - now() < 30 hari` (Req 15.4).

---

## Correctness Properties

Bagian ini mendefinisikan properti korektness universal untuk Platform. Sebuah properti adalah karakteristik atau perilaku yang harus berlaku pada seluruh eksekusi valid dari sistem—pernyataan formal tentang apa yang harus dilakukan sistem. Properti menjembatani spesifikasi yang dapat dibaca manusia dengan jaminan korektness yang dapat diverifikasi mesin.

Pengujian berbasis properti (PBT) sangat tepat untuk Platform ini karena banyak invariant melibatkan ruang input besar (banyak tenant, banyak Order, banyak Variant, sekuens webhook, urutan transisi state machine) yang tidak praktis dijelajahi dengan unit test berbasis contoh.

Daftar berikut adalah hasil konsolidasi dari prework — item redundan telah digabung sehingga setiap entri memiliki nilai validasi unik. Setiap entri **memvalidasi banyak acceptance criteria** sekaligus.

### Property 1: Isolasi Tenant pada Semua Query Domain

*For all* tenant T dan semua kueri data domain (Product, Variant, Inventory, Order, Customer, Voucher, Theme_Settings, Audit_Log, Cart, Address, Subscription, Invoice) yang dieksekusi oleh sesi terikat tenant T, hasil kueri **hanya** memuat baris dengan `tenant_id = T`, dan upaya mengakses sumber daya dengan `tenant_id ≠ T` selalu ditolak (404 atau 403) **dan** menambahkan satu baris pada `audit_log`.

**Validates: Requirements 2.2, 2.3, 5.1, 13.5, 13.6, 14.4, 16.2, 18.4, 22.1**

### Property 2: Stok Inventory Non-Negatif

*For all* sekuens operasi yang diizinkan (checkout, cancel, restock, manual adjust) atas catatan Inventory dari Variant V tanpa flag backorder, nilai `inventory.quantity` tetap merupakan bilangan bulat ≥ 0 setelah setiap operasi commit. Untuk Variant dengan `backorder_enabled = true`, checkout tetap berhasil meski `quantity = 0`, dan `order_item.backordered = true` ditandai pada item yang melebihi stok tersedia.

**Validates: Requirements 6.1, 6.6, 22.2**

### Property 3: Konservasi Stok pada Pembatalan Order

*For all* Order O yang dibuat melalui checkout sukses dengan kuantitas Q untuk Variant V, dan kemudian beralih ke status `cancelled` melalui jalur transisi mana pun (pembatalan oleh Merchant, expiry pembayaran, atau webhook `expire`/`cancel`/`deny`/`failure`) sebelum status `shipped` tercapai, total stok V setelah pembatalan kembali sama persis dengan total stok V sebelum checkout O dimulai.

**Validates: Requirements 6.4, 11.7, 12.6, 22.3**

### Property 4: Idempotency Checkout

*For all* permintaan checkout dengan tenant T, payload P, dan `Idempotency-Key` K yang dikirim dua kali atau lebih dalam jendela 24 jam, Platform mengembalikan **Order yang sama** (id sama) pada setiap respons sukses, dan jumlah baris pada tabel `order` dengan `(tenant_id, idempotency_key) = (T, K)` selalu tepat 1.

**Validates: Requirements 11.3, 22.5**

### Property 5: Idempotency Webhook Pembayaran (Midtrans)

*For all* sekuens pengiriman webhook Midtrans yang valid (signature lolos verifikasi) untuk satu `transaction_id` dengan jumlah dan urutan kedatangan apa pun (termasuk duplikasi dan re-delivery), state akhir Order yang terkait deterministik, dan setiap efek samping (perubahan status Order, perubahan stok Inventory, peningkatan/penurunan `voucher.usage_count`, pengiriman email transaksional, baris `order_status_history`) terjadi **paling banyak satu kali per transisi**.

**Validates: Requirements 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 22.4**

### Property 6: Idempotency Webhook Pengiriman

*For all* sekuens pengiriman webhook Shipping_Provider untuk satu Order dengan event yang sama (mis. `delivered`) yang dikirim dua kali atau lebih, state Order setelah pemrosesan deterministik, dan transisi Order_Status terjadi paling banyak sekali untuk event tersebut.

**Validates: Requirements 10.7, 22.10**

### Property 7: Konsistensi Total Order

*For all* Order O yang sudah dibuat, persamaan `O.total_idr = O.subtotal_idr - O.voucher_discount_idr + O.shipping_cost_idr` selalu berlaku, dengan `O.voucher_discount_idr ≥ 0`, `O.shipping_cost_idr ≥ 0`, `O.total_idr ≥ 0`, dan `O.subtotal_idr = Σ(item.unit_price_idr × item.quantity)` untuk semua `order_item` milik O. Cart subtotal sebelum checkout mengikuti definisi yang sama untuk Cart yang valid.

**Validates: Requirements 8.3, 11.2, 22.6**

### Property 8: Round-Trip Serialisasi Theme_Settings

*For all* objek Theme_Settings T yang valid (memenuhi schema template), `parse(serialize(T))` menghasilkan objek yang ekuivalen secara struktural dengan T, dan `serialize(parse(serialize(T))) = serialize(T)`.

**Validates: Requirements 4.3, 4.4, 22.7**

### Property 9: Konsistensi Penghitung Voucher

*For all* Voucher V pada tenant T, nilai `V.usage_count` selalu sama dengan jumlah Order pada tenant T yang menggunakan V dan saat ini berstatus `paid`, `packed`, `shipped`, atau `delivered`, dengan asumsi seluruh sekuens transisi Order_Status telah selesai diproses.

**Validates: Requirements 9.6, 9.7, 22.8**

### Property 10: Determinisme Transisi Order_Status

*For all* Order O dengan status saat ini S dan event E, fungsi transisi `transition(S, E)` adalah pure dan deterministik. Hanya transisi yang didefinisikan pada Requirement 13.1 yang mengembalikan status baru S′; transisi lain mengembalikan `InvalidTransition` dan **tidak mengubah** state Order. Email transaksional yang dipicu oleh suatu transisi dikirim **iff** transisi tersebut benar-benar terjadi.

**Validates: Requirements 12.5, 12.6, 13.1, 13.2, 17.1, 17.2, 17.3, 22.9**

### Property 11: Validasi Subdomain

*For all* string s, fungsi `isValidSubdomain(s)` mengembalikan `true` jika dan hanya jika s memenuhi regex `^[a-z0-9-]{3,30}$`, dan signup dengan subdomain s diterima oleh Platform jika dan hanya jika `isValidSubdomain(s) = true` **dan** s belum dipakai tenant lain.

**Validates: Requirements 1.2, 1.3**

### Property 12: Kebijakan Lockout Akun

*For all* sekuens upaya login {(t_i, success_i)} untuk satu akun, akun terkunci pada waktu t jika dan hanya jika dalam jendela 10 menit menjelang t terdapat ≥ 5 percobaan gagal berurutan tanpa keberhasilan, dan durasi lockout adalah 15 menit dari percobaan gagal kelima dalam jendela tersebut.

**Validates: Requirements 1.7**

### Property 13: Invariant Tepat Satu Owner per Tenant

*For all* tenant T dan setiap urutan operasi membership yang sukses (invite, accept, transfer ownership, role change, removal), jumlah `user_membership` dengan `(tenant_id = T, role = 'owner', status = 'active')` selalu sama dengan 1.

**Validates: Requirements 3.4, 3.5**

### Property 14: Penegakan Plan_Quota

*For all* tenant T, paket P, sumber daya R yang dibatasi kuota (Product yang dipublikasikan, Staff aktif, Custom_Domain, ukuran storage, email transaksional bulanan, Voucher), dan permintaan untuk menambah R, permintaan diterima jika dan hanya jika `count(R, T) < Plan_Quota(P, R)` setelah operasi commit. Penurunan paket tidak menghapus baris R apa pun, namun item yang melebihi kuota baru ditandai non-aktif.

**Validates: Requirements 3.7, 4.6, 5.7, 15.1, 19.2, 19.6**

### Property 15: SKU Unik per Tenant

*For all* tenant T dan dua Variant V₁, V₂ pada T, jika `V₁.id ≠ V₂.id` maka `V₁.sku ≠ V₂.sku`. Operasi insert atau update yang akan melanggar invariant ini ditolak oleh database constraint dan tidak menghasilkan baris ganda.

**Validates: Requirements 5.2**

### Property 16: Validasi Penerapan Voucher

*For all* Cart C dan Voucher V pada tenant yang sama, fungsi pure `applyVoucher(C, V, now)` mengembalikan:
- `Accepted(discountIdr)` jika dan hanya jika `V.starts_at ≤ now ≤ V.ends_at` **dan** `V.usage_count < V.usage_limit` **dan** `subtotal(C) ≥ V.min_purchase_idr`, dengan `discountIdr = min(computeDiscount(C, V), V.max_discount_idr or +∞)` dan `0 ≤ discountIdr ≤ subtotal(C)`;
- `Rejected(reason)` dengan reason yang sesuai (expired / usage_limit_reached / below_min_purchase / not_started) untuk pelanggaran masing-masing.

**Validates: Requirements 9.2, 9.3, 9.4, 9.5**

### Property 17: Penggabungan Cart Anonim ke Customer

*For all* Cart anonim A dengan token K dan Customer C pada tenant yang sama, setelah operasi `mergeCart(A, C)`:
- Untuk setiap SKU s yang muncul di kedua A dan cart milik C, kuantitas hasil = `qty_A(s) + qty_C(s)` dengan tutup atas pada batas Cart 50 item;
- Untuk setiap SKU s yang hanya muncul di salah satu, kuantitas hasil sama dengan asalnya;
- Cart anonim A tidak lagi dapat diakses dengan token K.

**Validates: Requirements 8.1, 8.2, 8.7**

### Property 18: Fallback Bahasa Storefront

*For all* konten C yang berisi peta `locale → translation`, locale yang diminta L, dan locale default D pada tenant, fungsi pure `selectTranslation(C, L, D)` mengembalikan `C[L]` jika tersedia, jika tidak `C[D]` jika tersedia, jika tidak nilai sentinel "missing translation" yang konsisten — dan tidak pernah konten dari tenant lain.

**Validates: Requirements 7.3, 7.4**

### Property 19: Slugifikasi SEO

*For all* string judul s yang non-kosong, `slug = slugify(s)` memenuhi `slug` cocok regex `^[a-z0-9]+(-[a-z0-9]+)*$`, `slug` tidak diawali atau diakhiri tanda hubung, panjang `slug ≤ 255`, dan `slugify(slugify(s)) = slugify(s)` (idempotent).

**Validates: Requirements 16.5**

### Property 20: Rate Limiting Endpoint Publik & Auth

*For all* identitas klien I (IP atau user) dan endpoint terlindungi E dengan kuota N permintaan per jendela W, untuk sekuens K permintaan dalam W: jika K ≤ N seluruhnya diterima (selain sebab lain), jika K > N maka tepat K − N permintaan terakhir mendapat respons 429.

**Validates: Requirements 21.3**

### Property 21: Penghapusan Customer & Anonimisasi Order

*For all* Customer C pada tenant T dan operasi `requestDelete(C)`, setelah commit dan setidaknya 30 hari berlalu (atau setelah hard-delete worker dijalankan dalam test), tidak ada endpoint membaca data identitas C (email/nama/telepon dikembalikan sebagai sentinel teranonimkan), namun seluruh Order historis milik C tetap ada dengan referensi customer di-anonimkan.

**Validates: Requirements 21.5**

### Property 22: Custom Domain Unik Global & Time-bound Verification

*For all* Custom_Domain D, paling banyak satu baris `custom_domain` aktif dengan `host = D` dapat ada pada Platform. Jika verifikasi DNS tidak sukses dalam 7 hari sejak penambahan, status berubah menjadi `failed` dan Merchant menerima email pemberitahuan; transisi balik ke `active` hanya terjadi setelah verifikasi ulang sukses.

**Validates: Requirements 15.5, 15.6, 15.7**

### Property 23: Siklus Billing & Downgrade

*For all* Subscription S berbayar dengan tanggal mulai d₀ dan tanpa cancel, periode billing ke-n adalah `[d₀ + (n−1) bulan, d₀ + n bulan)`. Setelah seluruh percobaan retry pembayaran gagal pada periode tertentu, `S.plan` berubah menjadi `free`. Setelah Merchant melakukan cancel pada saat τ dengan akhir periode aktif d_e, akses tetap berlaku sampai d_e dan beralih ke `free` pada d_e tanpa kehilangan data.

**Validates: Requirements 19.5, 19.6, 20.1, 20.5, 20.6**

### Property 24: Korektness Email Transaksional

*For all* transisi Order_Status yang termasuk dalam set yang memicu email (paid, shipped, cancelled, refunded), tepat satu email dari template yang sesuai di-enqueue per transisi, riwayat email tertulis pada record Order, dan kegagalan transient memicu hingga 3 retry dengan jeda eksponensial sebelum menjadi failure permanen yang dicatat ke `audit_log`.

**Validates: Requirements 17.1, 17.2, 17.3, 17.5, 17.6**

---

## Error Handling

### Klasifikasi Error

| Kelas | Contoh | Respons |
| --- | --- | --- |
| Validasi input | subdomain invalid, harga ≤ 0, file > 5MB | 400 dengan kode error spesifik |
| Otorisasi | sesi tidak ada, role kurang, cross-tenant | 401/403, audit log untuk cross-tenant |
| Tidak ditemukan | resource id valid bukan milik tenant | 404 (bukan 403, untuk cegah enumerasi) |
| Konflik | subdomain dipakai, SKU dobel, idempotency key reuse | 409 atau 200 (untuk idempotent reuse) |
| Kuota | plan_quota terlampaui | 402 / 409 dengan field `quota_exceeded` |
| Stok | insufficient_stock | 409 |
| Pembayaran gagal | snap init error | 502 dengan rollback (Req 11.5) |
| Eksternal time-out | shipping rate, midtrans | 503 dengan retry-after ke client |
| Webhook signature gagal | midtrans/biteship | 401 + audit (tidak diproses) |
| Rate limit | terlalu banyak request | 429 dengan `Retry-After` |
| Internal | kegagalan tak terduga | 500, korelasi ID dilog, alert dipicu |

### Pola Error

- **Atomic operations**: setiap perubahan state yang melibatkan ≥ 2 tabel dibungkus dalam transaksi DB tunggal. Jika gagal di tengah, rollback total. Tidak ada compensating action di luar transaksi.
- **Outbox pattern untuk side-effect**: pengiriman email, panggilan API eksternal pasca-commit dilakukan via tabel `outbox` + worker, sehingga side-effect tidak dieksekusi jika transaksi rollback (Req 17 retry).
- **Webhook accept-then-process**: webhook menerima 200 secepatnya setelah signature valid + persist; pemrosesan asinkron supaya provider tidak retry karena timeout.
- **Backoff eksponensial**: semua retry (email, billing, DNS verify, shipping create) menggunakan jitter eksponensial dengan batas atas yang dikonfigurasi.
- **Circuit breaker** pada adapter Midtrans dan Shipping ketika error rate > threshold; Storefront tidak boleh tumbang karena provider down.

---

## Caching, Rate Limiting, & Observability

### Caching

| Lapisan | Cache | TTL | Invalidasi |
| --- | --- | --- | --- |
| Edge | HTML storefront (ISR) | 60s default | Event `theme_published`, `product_published` (Req 4.5, 5.6) |
| API | Storefront katalog (read) | 30s | Idem |
| Domain Router | `host → tenant_id` map | 60s | Event `custom_domain_changed` |
| Plan_Quota | snapshot quota per plan | 5m | Update plan |
| Sitemap | `sitemap.xml` | s/d 60 menit | Event publikasi (Req 16.2) |

Cache **tidak boleh** menyilangkan tenant: kunci cache selalu dimulai dengan `tenant:{id}:` atau `host:{host}:`.

### Rate Limiting

- **Public storefront API**: per IP + per host, mis. 60 req/menit/IP untuk read, 10 req/menit/IP untuk add-to-cart.
- **Auth endpoint** (login/signup/reset): 10 req/menit/IP + 5 req/menit/email (Req 21.3, 1.7).
- **Webhook endpoint**: tidak rate-limit (provider-side), tetapi memiliki size cap.
- **Admin API**: 120 req/menit/user, ditambah burst.

Implementasi: token bucket di Redis, kunci `rl:{scope}:{key}`.

### Observability

- **Tracing**: OpenTelemetry pada semua handler. Span memuat `tenant_id`, `actor_id`, `correlation_id`, `request_path`.
- **Metrik kunci**:
  - `tenant_mismatch_total` (alarm > 0 dalam 5 menit).
  - `webhook_signature_invalid_total` per provider.
  - `checkout_idempotency_hit_total`.
  - `order_status_invalid_transition_total`.
  - `inventory_oversold_total` (harus selalu 0; alarm pada non-zero).
  - `voucher_counter_drift_total` (perbedaan agregat vs `usage_count`).
  - `email_send_failure_total`, `billing_attempt_failed_total`.
- **Log terstruktur**: JSON, wajib mengandung `tenant_id`, `correlation_id`, level, dan tidak pernah memuat password atau token mentah.
- **Audit log**: penyimpanan terpisah, append-only, retention ≥ 12 bulan.

---

## Security Considerations

### Transport & Storage

- Semua trafik melalui HTTPS, redirect dari HTTP (Req 21.1). HSTS preload setelah Custom_Domain stabil. Insforge Cloud sudah HTTPS by default; Edge proxy untuk Custom_Domain juga di-force HTTPS.
- TLS Custom_Domain melalui Edge proxy (Caddy on-demand TLS / Cloudflare for SaaS / ACM) di luar Insforge; auto-renew 30 hari sebelum expiry (Req 15.4).
- **Password hashing ditangani Insforge Auth** (bcrypt/argon2 sesuai konfigurasi Insforge); aplikasi tidak menyimpan/menghash password sendiri (Req 1.6, 21.2).
- Token kartu Midtrans, kunci API kurir, secret webhook disimpan di **Insforge Function environment variables** (encrypted at rest) atau Secret Manager eksternal yang dipanggil dari Function. Tidak pernah di repo, tidak pernah di log.
- Field sensitif yang harus di-DB (mis. `midtrans_token`, `merchant_api_key`) dienkripsi pada level kolom menggunakan PostgreSQL `pgcrypto` dengan key dari env Insforge Function.

### Verifikasi Webhook

- **Midtrans Snap notification**: signature SHA-512 dari `order_id + status_code + gross_amount + server_key` diverifikasi di dalam Insforge Function `webhook-midtrans-transaction` (Req 12.2). Mismatch → 401 + audit log (Req 12.3).
- **Midtrans Recurring**: pola identik di Function `webhook-midtrans-recurring`.
- **Shipping (Biteship)**: HMAC token / IP allowlist diverifikasi di Function `webhook-shipping`. Mismatch → 401 + audit.

### Otentikasi & Otorisasi

- **Insforge Auth** menerbitkan JWT yang ditandatangani RSA dengan custom claim `tenant_id`, `role`, `actor_kind` (staff/customer). Akses token pendek (15 menit) + refresh token rotating.
- Sesi Customer storefront: cookie HttpOnly + Secure + SameSite=Lax dari Insforge Auth, terikat ke tenant melalui scope domain dan claim `tenant_id`.
- **Role-based authorization** ditegakkan di dua tempat:
  1. RLS policy yang membaca `auth.jwt() ->> 'role'` untuk membatasi UPDATE pada tabel sensitif (mis. `subscription`, `custom_domain`, `user_membership`) hanya untuk role Owner/Admin (Req 3.6).
  2. Insforge Function memvalidasi role di awal handler untuk endpoint admin.
- **OAuth providers** (Google, dll) tersedia via Insforge Auth tanpa kode tambahan.
- CSRF: token untuk operasi state-changing dari browser; Insforge Auth cookie-based session sudah memitigasi.

### Input Hardening

- Validasi schema (Zod) di Insforge Function untuk semua payload.
- Sanitasi konten kaya (HTML deskripsi produk, theme content) dengan allowlist tag/attribute untuk mencegah XSS pada storefront.
- Upload file: validasi MIME server-side + magic bytes; storage di bucket terpisah; URL dengan signature jangka pendek (Req 4.7).

### Audit & Compliance

- Audit log untuk: cross-tenant access denial (Req 2.3), perubahan harga/stok/Order_Status/plan (Req 2.6), kegagalan signature webhook (Req 12.3), akses billing/API key (Req 21.6), penyesuaian stok manual (Req 6.5).
- Backup harian dengan retensi ≥ 14 hari, restore drill kuartalan (Req 21.7).
- Kebijakan privasi & syarat layanan platform tersedia; storefront dapat menambahkan kebijakan privasi sendiri (Req 21.4).
- Penghapusan akun Customer: PII dihapus dalam ≤ 30 hari, Order historis dianonimkan untuk akuntansi (Req 21.5, Property 21).

### Secret Hygiene Antar Tenant

- Secret yang merchant-spesifik (kunci API kurir, kredensial Midtrans Recurring per tenant) disimpan terpisah per tenant dan tidak boleh dibaca lintas tenant. Akses ke secret melewati `SecretsService` yang menerima `RequestContext` dan menolak akses lintas tenant (mengikuti pola Lapisan 2).

---

## Mapping Requirements ke Komponen Design

Tabel berikut memetakan setiap Requirement ke komponen design utamanya. Ini melengkapi mapping properti → requirement di atas dan memastikan tidak ada Requirement yang tidak teralamati.

| Req | Topik | Komponen Design Utama |
| --- | --- | --- |
| 1 | Pendaftaran Merchant | `MerchantOnboardingService`; Flow 1; data model 9.1; Property 11, 12 |
| 2 | Multi-tenant isolation | Tenant Resolver, Tenant-Scoped Repository, RLS opsional, audit; Property 1 |
| 3 | Staff & peran | `MembershipService`; data model 9.1; Property 13, 14 |
| 4 | Template & theme | `ThemeService`; data model 9.7; Property 8, 14 |
| 5 | Catalog & variant | `CatalogService`; data model 9.2; Property 14, 15 |
| 6 | Inventory | `InventoryService`; Flow 2; data model 9.3; Property 2, 3 |
| 7 | Multi-bahasa | `CatalogService` translation, `ThemeService`; Property 18 |
| 8 | Cart | `CartService`; data model 9.4; Property 7, 17 |
| 9 | Voucher | `VoucherService`; Flow 3; data model 9.4; Property 9, 16 |
| 10 | Shipping | `ShippingService` adapter; Flow 4; Property 6 |
| 11 | Checkout | `CheckoutService`; Flow 2; Property 3, 4, 7, 10 |
| 12 | Payment | `PaymentService` adapter; Flow 3; Property 5, 10 |
| 13 | Order management | `OrderService`, Order State Machine; Property 1, 10 |
| 14 | Customer storefront | `CustomerAccountService`; data model 9.6; Property 1 |
| 15 | Custom domain | Domain Router, `DomainService`, TLS Provisioner; Flow 6; Property 14, 22 |
| 16 | SEO | `SeoService`, Sitemap Worker; Property 19 |
| 17 | Email transaksional | `EmailService`, Email Worker; Property 24 |
| 18 | Analytics | `AnalyticsService`; Property 1 |
| 19 | Subscription & quota | `SubscriptionService`; Property 14, 23 |
| 20 | Billing recurring | `BillingService`, Billing Worker, Midtrans Recurring adapter; Flow 5; Property 23 |
| 21 | Security & privacy | Edge TLS, Secret Manager, `SecurityService`, audit log, backup; Property 20, 21 |
| 22 | Correctness properties | Properties 1–10 (langsung), 13, 15 (mendukung) |

---

## Testing Strategy

### Pendekatan Dual

Sistem ini diuji dengan dua jenis pengujian otomatis yang saling melengkapi:

1. **Unit & Example-Based Tests** — menguji contoh konkret, edge case, dan integrasi antar komponen.
2. **Property-Based Tests (PBT)** — memvalidasi properti universal di section sebelumnya.

PBT **diterapkan** pada Platform ini karena banyak invariant cocok untuk ruang input besar (multi-tenant isolation, idempotency, state machine, serialisasi). PBT **tidak diterapkan** pada lapisan-lapisan berikut (akan dicakup oleh strategi alternatif):

- Rendering UI Next.js storefront/admin → snapshot test + visual regression.
- Konfigurasi infrastruktur (TLS issuance, DNS provisioning) → smoke test + integration test pada staging.
- Integrasi pihak ketiga sungguhan (Midtrans Snap UI, gateway billing, email deliverability) → integration test 1–3 contoh + canary pada staging.
- Konten statis (kebijakan privasi, ToS, robots.txt) → smoke test.

### Library & Konfigurasi PBT

- **Library**: `fast-check` untuk Node.js + TypeScript (kompatibel dengan Jest/Vitest). Tidak menulis PBT engine sendiri.
- **Iterasi minimum**: 100 per properti (`fc.assert(prop, { numRuns: 100 })`).
- **Determinisme**: setiap PBT menyimpan seed counterexample agar reproducible.
- **Tag konvensi** pada setiap test PBT (komentar di atas test):

  ```
  // Feature: ecommerce-website-builder-saas, Property {N}: {judul properti dari design.md}
  ```

- **Tag tag-properti pada test name** untuk memudahkan pelacakan: `test('PROP-{N}: {judul}')`.

### Pemetaan Properti ke Test PBT

Setiap properti pada section *Correctness Properties* diimplementasikan oleh **satu** PBT test (boleh memiliki sub-properti internal di body test).

| Property | Pendekatan Test |
| --- | --- |
| 1 Tenant isolation | Generator: graph multi-tenant dengan data acak; oracle: hasil query == subset filter `tenant_id`. Cross-tenant access → 404/403 + audit count +1. |
| 2 Inventory non-negative | Generator: sekuens operasi (checkout/cancel/adjust) dengan kuantitas acak; assert `quantity ≥ 0` setelah tiap commit; backorder ditangani sebagai `order_item.backordered = true`. |
| 3 Stock conservation | Generator: stok awal + checkout + cancel; assert stok akhir = stok awal. Termasuk concurrent checkout via shrinking. |
| 4 Checkout idempotency | Generator: payload checkout + pasangan key; assert order_id sama untuk key sama, berbeda untuk key berbeda. |
| 5 Webhook Midtrans idempotency | Generator: sekuens webhook payload (settlement/expire/dll), termasuk duplikasi & shuffle; oracle: state akhir cocok dengan state machine + side-effect counts ≤ 1 per transisi unik. |
| 6 Webhook shipping idempotency | Sama dengan 5 untuk provider shipping. |
| 7 Order total | Generator: cart + voucher + shipping; oracle: arithmetic identity. |
| 8 Theme settings round-trip | Generator: arbitrary Theme_Settings sesuai schema; assert round-trip. |
| 9 Voucher counter | Generator: sekuens checkout/refund/cancel; oracle: agregasi == counter. |
| 10 Order_Status determinism | State machine: implementasi pure; properti: idempotent untuk event yang sama-saat-status-tidak-berubah; assert hanya transisi diizinkan menghasilkan state baru. |
| 11 Subdomain validation | Generator: string acak; oracle regex. |
| 12 Lockout policy | Generator: sekuens (timestamp, success); oracle policy. |
| 13 Owner uniqueness | Generator: sekuens membership ops; assert count(owner active per tenant) = 1. |
| 14 Plan_Quota | Generator: paket + sumber daya + jumlah; oracle: lookup. |
| 15 SKU uniqueness | Generator: insert/update variants; oracle: tidak ada duplikat. |
| 16 Voucher application | Generator: cart + voucher + now; oracle: pure function. |
| 17 Cart merge | Generator: dua cart; oracle: union by SKU + cap 50. |
| 18 Translation fallback | Generator: konten i18n + locale; oracle: select function. |
| 19 Slug | Generator: judul; oracle: regex + idempotent. |
| 20 Rate limiter | Generator: sekuens timestamp request; oracle: bucket policy. |
| 21 Customer privacy delete | Generator: customer + order historis; assert pasca-delete: PII anon, order tetap ada. |
| 22 Custom domain | Generator: pasangan tenant+host; assert global unique + state machine 7-hari. |
| 23 Billing cycle | Generator: tanggal mulai + skenario gagal/cancel; oracle: arithmetic + downgrade. |
| 24 Email transaksional | Generator: sekuens transisi Order_Status; mock email queue; assert dispatch count + retry policy. |

### Coverage Unit/Integration Tests

Acceptance criteria yang **tidak** menjadi properti tetap dicakup:

- **Smoke tests**: Req 1.6, 3.1, 4.1, 7.1, 17.4, 19.1, 21.1, 21.2, 21.4, 21.7.
- **Example unit tests**: Req 7.5, 10.3, 15.2, 16.1, 16.3, 16.4, 19.7, 20.7.
- **Integration tests** (1–3 contoh, staging atau dengan mocks high-fidelity): Req 1.4, 4.5, 5.6, 8.6, 10.1, 10.2, 10.5, 10.6, 11.4, 12.1, 13.3, 15.3, 15.4, 18.5, 20.2.

### Lingkungan Test

- **Unit + PBT**: in-memory fakes untuk DB transaksi (atau test container PostgreSQL); mock Midtrans, Biteship, SMTP.
- **Integration**: PostgreSQL via Docker Compose, Redis, S3 emulator (LocalStack), Midtrans sandbox, Biteship sandbox.
- **End-to-end staging**: subdomain dummy, custom domain test, sertifikat staging Let's Encrypt.

### Continuous Verification

- CI pipeline menjalankan unit + PBT pada setiap PR. Time budget PBT ≤ 5 menit; counterexample disimpan sebagai artefak.
- Integration tests berjalan pada merge ke `main`.
- Synthetic monitoring di production untuk: signup → publish → checkout → webhook → order paid (per region).

---

## Rangkuman Keputusan Design Utama

1. **Backend menggunakan Insforge BaaS** — PostgreSQL terkelola, Auth (JWT RSA + OAuth), Storage, Functions (Deno + TypeScript), Realtime, RLS, dan AI Gateway dalam satu platform. Mengurangi boilerplate API/CRUD secara signifikan, RLS native untuk isolasi multi-tenant, auto REST API mempercepat iterasi, dan Functions Deno mendukung TypeScript modul pure (cocok untuk PBT). Komponen di luar Insforge: Edge proxy (Custom_Domain TLS), Midtrans, Biteship/RajaOngkir, SMTP provider.
2. **Shared schema + `tenant_id` + RLS Policy Insforge sebagai sumber kebenaran utama** isolasi tenant. Empat lapisan pertahanan: Edge tenant resolution → RLS → SDK wrapper + filter eksplisit → audit & monitoring (Req 2, Property 1).
3. **Logika domain dipisah**: CRUD sederhana memakai Insforge auto REST API (PostgREST-style); orchestrator multi-tabel transaksional (signup, checkout, transition order, webhook handlers) memakai Insforge Functions; cron jobs memakai Insforge Scheduled Functions.
4. **State machine Order sebagai modul pure TypeScript** yang dipanggil dari Insforge Functions — mendukung Property 10, 24 dan memudahkan PBT.
5. **Idempotency dua tingkat** (Redis edge cache fast-path + tabel `idempotency_key` PostgreSQL dengan UNIQUE constraint) untuk checkout dan webhook — mendukung Property 4, 5, 6.
6. **Outbox + scheduled function dispatcher** untuk side-effect pasca-commit — INSERT outbox di transaksi yang sama dengan perubahan state; Scheduled Function membaca outbox + dispatch ke handler eksternal (email, webhook keluar). Mencegah pengiriman email/perubahan eksternal saat transaksi rollback (Req 11.5, 17, 22.4).
7. **Domain Router & Custom_Domain TLS terpisah dari Insforge** — Edge proxy (Caddy on-demand TLS / Cloudflare for SaaS) menangani pemetaan host → tenant_id sebelum trafik mencapai Next.js, sehingga Insforge tetap sederhana dan TLS auto-renew tidak menyentuh business logic (Req 15).
8. **Adapter shipping & payment terabstraksi** — interface `ShippingAdapter` dan `PaymentAdapter` diimplementasikan sebagai modul TypeScript yang di-import oleh beberapa Function. Menukar Biteship ↔ RajaOngkir atau provider Midtrans → adapter lain tidak menyebar ke service.
9. **PBT sebagai jaminan korektness inti** untuk invariant multi-tenant, idempotency, dan state machine; example/integration tests untuk integrasi pihak ketiga dan rendering UI. PBT dijalankan terhadap modul pure TypeScript dan terhadap Insforge dengan test database lokal (self-hosted Insforge via Docker).
