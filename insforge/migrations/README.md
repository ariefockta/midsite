# Migrasi Insforge

Folder ini berisi DDL migrasi untuk skema domain Midsite.

## Cara menjalankan (dev lokal)

Setelah `docker compose up -d` (Postgres siap), jalankan:

```pwsh
# Dari root repo
docker exec -i midsite-postgres psql -U postgres -d insforge < insforge/migrations/001_init_tenant_and_membership.sql
docker exec -i midsite-postgres psql -U postgres -d insforge < insforge/migrations/002_catalog_minimal.sql
docker exec -i midsite-postgres psql -U postgres -d insforge < insforge/migrations/003_seed_demo_tenant.sql
```

Atau pakai script bantuan: `npm run db:migrate` (lihat `package.json` root).

## Urutan

1. `001_init_tenant_and_membership.sql` — tabel `tenant`, `plan`, `subscription`, `user_membership` + RLS dasar + trigger immutability `tenant_id`.
2. `002_catalog_minimal.sql` — `category`, `product`, `variant`, `inventory` + RLS storefront/admin.
3. `003_seed_demo_tenant.sql` — seed tenant `demo` dengan 2 produk untuk pengembangan storefront.

Migrasi tambahan (cart, order, payment, voucher, dll) ada di tasks.md, akan ditambahkan saat fitur tersebut diimplementasi.
