# Deployment Guide — Midsite SaaS

## Prerequisites

- VPS with Docker + Docker Compose (Ubuntu 22.04+ recommended)
- Domain pointing to your server (A record + wildcard *.domain)
- Midtrans production account (optional: Biteship, Resend)

## Quick Deploy (5 Steps)

### 1. Setup Server

```bash
# SSH into your server
ssh root@your-server-ip

# Install Docker
curl -fsSL https://get.docker.com | sh

# Clone repo
git clone <your-repo-url> /opt/midsite
cd /opt/midsite
```

### 2. Configure Environment

```bash
cp .env.production .env
nano .env  # Fill in your real values
```

Required values to change:
- `DOMAIN` — your domain (e.g., midsite.id)
- `POSTGRES_PASSWORD` — strong random password
- `JWT_SECRET` — min 32 chars random string
- `ENCRYPTION_KEY` — 32 chars random string
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`
- `MIDTRANS_SERVER_KEY` / `MIDTRANS_CLIENT_KEY`
- `SMTP_*` — email service credentials

Generate random strings:
```bash
openssl rand -hex 32  # For JWT_SECRET
openssl rand -hex 16  # For ENCRYPTION_KEY (32 hex chars)
openssl rand -base64 24  # For POSTGRES_PASSWORD
```

### 3. Setup DNS (Cloudflare Recommended)

Add these DNS records pointing to your server IP:

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| A | @ | your-server-ip | ✓ |
| A | * | your-server-ip | ✓ |
| A | admin | your-server-ip | ✓ |

Wildcard `*` enables tenant subdomains (demo.yourdomain.com, toko1.yourdomain.com, etc.)

### 4. SSL Certificate

```bash
# First, start nginx without SSL for certbot challenge
# Temporarily edit nginx conf to listen on port 80 only

# Get wildcard cert (requires Cloudflare DNS plugin for wildcard)
# Option A: Cloudflare DNS validation (recommended for wildcard)
apt install certbot python3-certbot-dns-cloudflare
certbot certonly --dns-cloudflare \
  --dns-cloudflare-credentials /root/.cloudflare.ini \
  -d yourdomain.com -d '*.yourdomain.com'

# Option B: HTTP challenge (non-wildcard, simpler)
certbot certonly --webroot -w /var/www/certbot \
  -d yourdomain.com -d admin.yourdomain.com
```

### 5. Deploy

```bash
cd /opt/midsite

# Build and start
docker compose -f docker/docker-compose.prod.yml up -d --build

# Run migrations
docker exec midsite-postgres psql -U midsite_prod -d insforge \
  -f /docker-entrypoint-initdb.d/01-init.sql

# Apply all migrations (run in order)
for f in insforge/migrations/0*.sql; do
  docker exec -i midsite-postgres psql -U midsite_prod -d insforge < "$f"
done

# Activate production RLS
docker exec -i midsite-postgres psql -U midsite_prod -d insforge \
  < insforge/migrations/013_rls_production_activate.sql

# Verify
docker compose -f docker/docker-compose.prod.yml ps
curl https://yourdomain.com  # Should return storefront
curl https://admin.yourdomain.com  # Should return admin login
```

## Post-Deploy Checklist

- [ ] Midtrans: Set webhook URL to `https://yourdomain.com/api/webhooks/midtrans`
- [ ] Midtrans: Enable "Payment Notification URL" in dashboard
- [ ] Test checkout → payment → webhook → order status update
- [ ] Test email delivery (check spam folder)
- [ ] Create first tenant via admin panel
- [ ] Verify tenant isolation (tenant A can't see tenant B data)

## Updating

```bash
cd /opt/midsite
git pull
docker compose -f docker/docker-compose.prod.yml up -d --build
```

## Monitoring

```bash
# Logs
docker compose -f docker/docker-compose.prod.yml logs -f storefront
docker compose -f docker/docker-compose.prod.yml logs -f admin

# Database backup (manual)
docker exec midsite-postgres pg_dump -U midsite_prod insforge > backup_$(date +%Y%m%d).sql

# Setup automated daily backup (2 AM)
chmod +x scripts/backup.sh
echo "0 2 * * * /opt/midsite/scripts/backup.sh >> /var/log/midsite-backup.log 2>&1" | crontab -

# Health check
curl https://yourdomain.com/api/health
```

## Uptime Monitoring (Gratis)

Daftar di [Betteruptime.com](https://betteruptime.com) atau [UptimeRobot](https://uptimerobot.com):
- Monitor: `https://yourdomain.com/api/health`
- Interval: 5 menit
- Alert via: email/Telegram/WhatsApp

## Rollback

```bash
# Restore from backup
docker exec -i midsite-postgres psql -U midsite_prod -d insforge < backup_20260601.sql

# Revert to previous image
docker compose -f docker/docker-compose.prod.yml down
git checkout HEAD~1
docker compose -f docker/docker-compose.prod.yml up -d --build
```

## Architecture

```
                    ┌─────────────┐
                    │  Cloudflare │  (DNS + SSL + CDN)
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │    Nginx    │  :80/:443
                    └──┬──────┬──┘
                       │      │
          ┌────────────▼┐  ┌──▼───────────┐
          │  Storefront │  │    Admin     │
          │  (Next.js)  │  │  (Next.js)  │
          │   :3000     │  │   :3001     │
          └──────┬──────┘  └──────┬──────┘
                 │                │
          ┌──────▼────────────────▼──────┐
          │         PostgREST            │  (Auto REST API)
          └──────────────┬───────────────┘
                         │
          ┌──────────────▼───────────────┐
          │     PostgreSQL + Insforge     │  (Data + Auth)
          └──────────────────────────────┘
```
