# Deployment Guide - Midsite SaaS

## Prasyarat

- VPS Linux dengan Docker dan Docker Compose.
- DNS `@`, `admin`, `superadmin`, dan wildcard `*` mengarah ke VPS.
- Sertifikat TLS wildcard yang diterbitkan dengan DNS-01.
- Akun produksi Midtrans dan SMTP.

Catatan payment v1:

- Midtrans Merchant digunakan untuk billing subscription tenant ke Midsite.
- Transaksi customer tenant tidak diarahkan ke saldo/escrow Midsite pada go-live v1.
- Untuk customer tenant, gunakan manual payment/COD/QRIS tenant sampai fitur per-tenant payment gateway siap.

## 1. Environment

```bash
cp .env.example .env
nano .env
```

Tambahkan `SMTP_USER` dan `SMTP_PASS` untuk provider SMTP production, serta variabel `BACKUP_*` sesuai bagian Backup sebelum deploy. Jangan commit file `.env`.

Jalankan preflight sebelum build:

```bash
node scripts/production-preflight.mjs .env
```

Nilai wajib:

- `DOMAIN`
- `LETSENCRYPT_DIR`
- `POSTGRES_PASSWORD`, `JWT_SECRET`, `ENCRYPTION_KEY`
- `INSFORGE_SERVICE_KEY`
- `SA_USERNAME`, `SA_PASSWORD`, `SA_SESSION_SECRET`
- `ADMIN_SESSION_SECRET`, `CUSTOMER_SESSION_SECRET`, `ORDER_ACCESS_SECRET`
- `BILLING_CRON_SECRET`
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION=true`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

Gunakan secret acak yang berbeda untuk setiap variabel:

```bash
openssl rand -hex 32
```

## 2. TLS wildcard

Wildcard tidak dapat diterbitkan dengan HTTP challenge. Gunakan DNS-01, misalnya Cloudflare:

```bash
apt-get update
apt-get install -y certbot python3-certbot-dns-cloudflare
chmod 600 /root/.cloudflare.ini

certbot certonly --dns-cloudflare \
  --dns-cloudflare-credentials /root/.cloudflare.ini \
  -d example.com -d '*.example.com'
```

Atur:

```dotenv
DOMAIN=example.com
LETSENCRYPT_DIR=/etc/letsencrypt
```

Compose memasang direktori sertifikat host secara read-only ke Nginx. Renewal dijalankan di host:

```bash
systemctl enable --now certbot.timer
certbot renew --dry-run
```

## 3. Deploy

```bash
docker compose -f docker/docker-compose.prod.yml config
docker compose -f docker/docker-compose.prod.yml up -d --build

for f in insforge/migrations/*.sql; do
  docker exec -i midsite-postgres \
    psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "${POSTGRES_DB:-insforge}" < "$f"
done

docker compose -f docker/docker-compose.prod.yml ps
docker exec midsite-nginx nginx -t
```

Compose menyediakan volume baru `midsite-app-media-data` untuk upload gambar milik aplikasi. Volume lama `midsite-storage-data` tetap dipertahankan sebagai sumber media legacy; jangan hapus sebelum semua objek lama dipindahkan dan diverifikasi.

**Status migrasi Supabase:** target sekarang Supabase Cloud. Paket dan server-client SSR untuk admin/storefront sudah ditambahkan sebagai fondasi, tetapi login, OTP, tenant, billing, customer auth, dan storage runtime belum dipindahkan dan belum ada project Supabase yang terhubung. Nilai Supabase di `.env.example` hanya placeholder. Migrasi `043_auth_user_direct_postgres.sql` adalah artefak jalur custom-auth lama—jangan anggap itu migrasi Supabase atau jalankan di project Supabase tanpa peninjauan. Jangan cutover atau hapus Insforge/PostgREST/volume lama sebelum skema, pemetaan user/membership, Auth, Storage, backup, dan rollback diuji.

Setelah sertifikat diperbarui:

```bash
docker exec midsite-nginx nginx -s reload
```

## 4. Verifikasi wajib

```bash
curl -fsS https://example.com/api/health
curl -I https://admin.example.com/login
curl -I https://superadmin.example.com/login
```

- Uji registrasi/login customer dan merchant.
- Uji subscription tenant ke Midsite: pembayaran nyata nominal kecil, webhook, invoice, status paket, dan refund.
- Uji checkout customer tenant sesuai metode v1: manual payment/COD/QRIS tenant dan perubahan status paid oleh admin tenant.
- Pastikan tenant A tidak dapat membaca atau mengubah data tenant B.
- Uji upload gambar produk di production, pastikan URL `/api/media/...` dapat dibuka dan file tetap ada setelah container admin/storefront dibuat ulang.
- Set Notification URL Midtrans ke endpoint webhook aplikasi yang dipakai.
- Uji email OTP dan notifikasi.
- Aktifkan uptime monitoring untuk `/api/health`.

## 5. Backup

Pasang `gpg`, AWS CLI, dan isi konfigurasi `BACKUP_*`. Script akan gagal jika enkripsi atau upload offsite tidak tersedia.

Jalankan `scripts/backup.sh` setiap hari. Script mencadangkan PostgreSQL, volume media legacy `midsite-storage-data`, dan volume aplikasi `midsite-app-media-data`; seluruh arsip dienkripsi AES-256, diberi checksum, lalu diunggah ke S3/R2.

Contoh cron:

```bash
0 2 * * * /opt/midsite/scripts/backup.sh >> /var/log/midsite-backup.log 2>&1
```

Lakukan restore drill berkala:

```bash
DB_BACKUP_FILE=/path/midsite-db-....sql.gz.gpg \
STORAGE_BACKUP_FILE=/path/midsite-storage-....tar.gz.gpg \
APP_MEDIA_BACKUP_FILE=/path/midsite-app-media-....tar.gz.gpg \
./scripts/verify-backup.sh
```

Checklist UAT dan sign-off tersedia di `deploy/GO_LIVE_CHECKLIST.md`.

## 6. Update

```bash
git pull --ff-only
docker compose -f docker/docker-compose.prod.yml config
docker compose -f docker/docker-compose.prod.yml up -d --build
```

Jangan melakukan rollback database dengan menghapus migration. Gunakan backup dan prosedur rollback yang sudah diuji.
