#!/usr/bin/env bash
# Restore drill for an encrypted DB backup and integrity check for storage backup.
# Usage:
#   DB_BACKUP_FILE=/path/db.sql.gz.gpg \
#   STORAGE_BACKUP_FILE=/path/storage.tar.gz.gpg \
#   APP_MEDIA_BACKUP_FILE=/path/app-media.tar.gz.gpg \
#   BACKUP_PASSPHRASE=... ./scripts/verify-backup.sh

set -Eeuo pipefail
umask 077

DB_BACKUP_FILE="${DB_BACKUP_FILE:-}"
STORAGE_BACKUP_FILE="${STORAGE_BACKUP_FILE:-}"
APP_MEDIA_BACKUP_FILE="${APP_MEDIA_BACKUP_FILE:-}"
RESTORE_IMAGE="${RESTORE_IMAGE:-ghcr.io/insforge/postgres:v15.13.3}"
RESTORE_CONTAINER="midsite-restore-drill-$(date -u +%Y%m%d%H%M%S)"
RESTORE_PASSWORD="restore-drill-$(date -u +%s)-temporary"
TMP_DIR="$(mktemp -d)"

cleanup() {
  docker rm -f "$RESTORE_CONTAINER" >/dev/null 2>&1 || true
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

[[ -n "${BACKUP_PASSPHRASE:-}" ]] || { echo "BACKUP_PASSPHRASE wajib diisi" >&2; exit 1; }
[[ -f "$DB_BACKUP_FILE" ]] || { echo "DB_BACKUP_FILE tidak ditemukan" >&2; exit 1; }
[[ -f "$STORAGE_BACKUP_FILE" ]] || { echo "STORAGE_BACKUP_FILE tidak ditemukan" >&2; exit 1; }
[[ -f "$APP_MEDIA_BACKUP_FILE" ]] || { echo "APP_MEDIA_BACKUP_FILE tidak ditemukan" >&2; exit 1; }

decrypt() {
  local source_file="$1"
  local output_file="$2"
  printf '%s' "$BACKUP_PASSPHRASE" | gpg \
    --batch \
    --yes \
    --pinentry-mode loopback \
    --passphrase-fd 0 \
    --decrypt \
    --output "$output_file" \
    "$source_file"
}

decrypt "$DB_BACKUP_FILE" "${TMP_DIR}/database.sql.gz"
decrypt "$STORAGE_BACKUP_FILE" "${TMP_DIR}/storage.tar.gz"
decrypt "$APP_MEDIA_BACKUP_FILE" "${TMP_DIR}/app-media.tar.gz"

gzip -t "${TMP_DIR}/database.sql.gz"
tar -tzf "${TMP_DIR}/storage.tar.gz" >/dev/null
tar -tzf "${TMP_DIR}/app-media.tar.gz" >/dev/null

docker run -d \
  --name "$RESTORE_CONTAINER" \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD="$RESTORE_PASSWORD" \
  -e POSTGRES_DB=insforge \
  "$RESTORE_IMAGE" \
  postgres \
  -c shared_preload_libraries=pg_cron \
  -c cron.database_name=insforge \
  -c app.encryption_key=restore-drill-encryption-key-32chars >/dev/null

for _ in $(seq 1 60); do
  if docker exec "$RESTORE_CONTAINER" pg_isready -U postgres >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
docker exec "$RESTORE_CONTAINER" pg_isready -U postgres >/dev/null

docker exec "$RESTORE_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d insforge -c "
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'project_admin') THEN CREATE ROLE project_admin NOLOGIN BYPASSRLS; END IF;
END
\$\$;" >/dev/null

gzip -dc "${TMP_DIR}/database.sql.gz" \
  | docker exec -i "$RESTORE_CONTAINER" \
      psql -v ON_ERROR_STOP=1 -U postgres -d insforge >/dev/null

TABLE_COUNT="$(docker exec "$RESTORE_CONTAINER" psql -U postgres -d insforge -Atc \
  "select count(*) from information_schema.tables where table_schema = 'public';")"
[[ "$TABLE_COUNT" -gt 0 ]] || { echo "Restore tidak menghasilkan tabel public" >&2; exit 1; }

echo "Restore drill berhasil: ${TABLE_COUNT} tabel public, arsip legacy storage, dan app media valid."
