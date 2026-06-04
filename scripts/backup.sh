#!/bin/bash
# Automated PostgreSQL backup script
# Add to cron: 0 2 * * * /opt/midsite/scripts/backup.sh
#
# Keeps last 7 daily backups locally.
# Optional: upload to Cloudflare R2 or S3.

set -e

BACKUP_DIR="/opt/midsite/backups"
DB_CONTAINER="midsite-postgres"
DB_USER="${POSTGRES_USER:-midsite_prod}"
DB_NAME="${POSTGRES_DB:-insforge}"
RETENTION_DAYS=7
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/midsite_${TIMESTAMP}.sql.gz"

# Create backup directory
mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting backup..."

# Dump and compress
docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"

# Check if backup was created successfully
if [ -f "$BACKUP_FILE" ] && [ -s "$BACKUP_FILE" ]; then
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo "[$(date)] Backup successful: $BACKUP_FILE ($SIZE)"
else
    echo "[$(date)] ERROR: Backup failed!"
    exit 1
fi

# Remove old backups
find "$BACKUP_DIR" -name "midsite_*.sql.gz" -mtime +${RETENTION_DAYS} -delete
echo "[$(date)] Cleaned up backups older than ${RETENTION_DAYS} days"

# Optional: Upload to Cloudflare R2 (uncomment if configured)
# Requires: apt install awscli
# Configure: aws configure --profile r2
#
# R2_BUCKET="midsite-backups"
# R2_ENDPOINT="https://<ACCOUNT_ID>.r2.cloudflarestorage.com"
# aws s3 cp "$BACKUP_FILE" "s3://${R2_BUCKET}/$(basename $BACKUP_FILE)" \
#   --endpoint-url "$R2_ENDPOINT" --profile r2
# echo "[$(date)] Uploaded to R2: $(basename $BACKUP_FILE)"

# Encrypt backup (uncomment if BACKUP_PASSPHRASE is set)
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
    gpg --batch --yes --passphrase "$BACKUP_PASSPHRASE" --symmetric --cipher-algo AES256 "$BACKUP_FILE"
    rm -f "$BACKUP_FILE"
    BACKUP_FILE="${BACKUP_FILE}.gpg"
    echo "[$(date)] Backup encrypted: $BACKUP_FILE"
    echo "  To decrypt: gpg --decrypt --output backup.sql.gz $BACKUP_FILE"
fi

echo "[$(date)] Backup complete!"
