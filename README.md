# Midsite — SaaS Website Builder Ecommerce

Platform multi-tenant SaaS untuk UMKM Indonesia membuat dan menjalankan toko online sendiri. Backend menggunakan **Insforge** (BaaS), frontend Next.js + shadcn-style UI primitives, integrasi Midtrans (pembayaran) dan Biteship (kurir).

Spec lengkap ada di `.kiro/specs/ecommerce-website-builder-saas/`.

## Stack

- **Frontend**: Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + UI primitives ala shadcn
- **Backend**: Insforge BaaS (PostgreSQL + Auth + Storage + Functions Deno + Realtime + RLS)
- **Pembayaran**: Midtrans Snap + Recurring (TBD)
- **Pengiriman**: Biteship / RajaOngkir (TBD)
- **Testing**: Vitest + fast-check (PBT) — TBD

## Struktur monorepo

```
apps/
  storefront/   # Next.js — toko publik per tenant (port 3000)
  admin/        # Next.js — dashboard merchant (port 3001)
packages/
  shared/       # Types, errors, UI primitives, Insforge SDK wrapper
  domain/       # Modul pure: state machine order, slugify, voucher, cart, i18n
insforge/
  migrations/   # DDL + RLS policies
  functions/    # Insforge Functions (Deno + TypeScript) — TBD
docker/
  docker-compose.yml  # Insforge self-hosted lokal
scripts/
  migrate.ps1   # Jalankan semua migrasi DB
```

## Quick start

```pwsh
# 1. Salin env (sekali saja)
copy .env.example .env
copy docker/.env.example docker/.env

# 2. Pull image & start Insforge stack
#    (pertama kali ~3-5 menit untuk pull image dari ghcr.io)
npm run dev:up

# 3. Tunggu semua container healthy, lalu jalankan migrasi
npm run db:migrate

# 4. Di terminal terpisah jalankan storefront + admin
npm run dev:storefront
npm run dev:admin
```

## Akses dev

| URL | Untuk |
|---|---|
| http://localhost:3000 | Storefront tenant default development (`DEFAULT_TENANT_SUBDOMAIN`) |
| http://demo.localhost:3000 | Storefront tenant `demo` (subdomain wildcard di localhost) |
| http://localhost:3003 | Landing page Midsite |
| http://localhost:3001 | Admin dashboard Midsite (login dulu) |
| http://localhost:7130/dashboard | Insforge dashboard (kelola DB, Auth, Storage, Functions) |
| http://localhost:5430 | PostgREST API langsung (tabel domain) |
| http://localhost:8025 | MailHog (cek email transaksional) |

Untuk subdomain wildcard di Windows tanpa edit `hosts`, Chrome/Edge/Firefox modern sudah memetakan `*.localhost` ke `127.0.0.1` secara otomatis.

## Akun admin

Pertama kali jalan, daftar akun via tombol **Daftar** di halaman login admin (http://localhost:3001/login). Akun ini disimpan di Insforge Auth.

## Fitur frontend yang sudah jalan

- ✅ Resolusi tenant dari subdomain (middleware Next.js)
- ✅ Storefront: list produk, detail produk, cart (cookie-based, server actions), header dengan badge keranjang
- ✅ Admin: login/signup via Insforge Auth, dashboard ringkas, list produk dengan thumbnail, tambah produk + upload gambar ke Insforge Storage
- ✅ UI primitives: Button (variants), Card, Input, Textarea, Label
- ✅ Modul domain pure (siap di-PBT-kan): order state machine, slugify, voucher, cart subtotal/merge, i18n fallback, subdomain validator

## Yang belum (next iteration)

- Checkout + integrasi Midtrans Snap (Insforge Function `checkout`)
- Insforge Functions untuk webhook Midtrans + shipping (idempotency)
- Custom JWT claim writer (set `tenant_id` saat user pilih tenant aktif) — saat ini admin pakai service key untuk read
- PBT suite dengan fast-check untuk 24 correctness properties
- Multi-tenant isolation testing dengan RLS aktif penuh

## Catatan tentang RLS

Saat tahap MVP frontend, admin dashboard mengakses PostgREST dengan `INSFORGE_SERVICE_KEY` yang di-bypass RLS. Storefront publik akan di-switch ke akses anon dengan claim `storefront_tenant_id` (belum aktif) saat tenant resolution sudah disempurnakan ke claim JWT. Sementara, query storefront pakai filter `tenant_id` eksplisit di server-side fetch.

Lihat `design.md` bagian *Tenant Isolation Strategy* untuk arsitektur 4-lapis penuh.
