#!/usr/bin/env bash
# Encrypted PostgreSQL, legacy storage, and app-media backup with offsite upload.
# Cron example: 0 2 * * * /opt/midsite/scripts/backup.sh

set -Eeuo pipefail
umask 077

ENV_FILE="${ENV_FILE:-/opt/midsite/.env}"
if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

BACKUP_DIR="${BACKUP_DIR:-/opt/midsite/backups}"
DB_CONTAINER="${DB_CONTAINER:-midsite-postgres}"
DB_USER="${POSTGRES_USER:-midsite_prod}"
DB_NAME="${POSTGRES_DB:-insforge}"
STORAGE_VOLUME="${STORAGE_VOLUME:-midsite-storage-data}"
APP_MEDIA_VOLUME="${APP_MEDIA_VOLUME:-midsite-app-media-data}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
S3_BUCKET="${BACKUP_S3_BUCKET:-}"
S3_PREFIX="${BACKUP_S3_PREFIX:-production}"
S3_ENDPOINT="${BACKUP_S3_ENDPOINT:-}"
S3_REGION="${BACKUP_S3_REGION:-auto}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"

DB_PLAIN="${BACKUP_DIR}/midsite-db-${TIMESTAMP}.sql.gz"
STORAGE_PLAIN="${BACKUP_DIR}/midsite-storage-${TIMESTAMP}.tar.gz"
MEDIA_PLAIN="${BACKUP_DIR}/midsite-app-media-${TIMESTAMP}.tar.gz"
DB_ENCRYPTED="${DB_PLAIN}.gpg"
STORAGE_ENCRYPTED="${STORAGE_PLAIN}.gpg"
MEDIA_ENCRYPTED="${MEDIA_PLAIN}.gpg"

cleanup() {
  rm -f "$DB_PLAIN" "$STORAGE_PLAIN" "$MEDIA_PLAIN"
}
trap cleanup EXIT

fail() {
  echo "[$(date -u --iso-8601=seconds)] ERROR: $*" >&2
  exit 1
}

command -v docker >/dev/null || fail "docker tidak ditemukan"
command -v gzip >/dev/null || fail "gzip tidak ditemukan"
command -v gpg >/dev/null || fail "gpg tidak ditemukan"
command -v sha256sum >/dev/null || fail "sha256sum tidak ditemukan"
command -v aws >/dev/null || fail "aws CLI wajib untuk backup offsite"

[[ -n "${BACKUP_PASSPHRASE:-}" ]] || fail "BACKUP_PASSPHRASE wajib diisi"
[[ ${#BACKUP_PASSPHRASE} -ge 32 ]] || fail "BACKUP_PASSPHRASE minimal 32 karakter"
[[ -n "$S3_BUCKET" ]] || fail "BACKUP_S3_BUCKET wajib diisi"
[[ -n "${POSTGRES_PASSWORD:-}" ]] || fail "POSTGRES_PASSWORD wajib diisi"

mkdir -p "$BACKUP_DIR"
echo "[$(date -u --iso-8601=seconds)] Memulai backup database, legacy storage, dan app media"

docker run --rm \
  --network "container:${DB_CONTAINER}" \
  -e PGPASSWORD="$POSTGRES_PASSWORD" \
  postgres:15-alpine \
  pg_dump \
  -h 127.0.0.1 \
  -p 5432 \
  --no-owner \
  --no-privileges \
  -U "$DB_USER" \
  "$DB_NAME" | gzip -9 > "$DB_PLAIN"

[[ -s "$DB_PLAIN" ]] || fail "dump database kosong"
gzip -t "$DB_PLAIN" || fail "arsip database rusak"

docker volume inspect "$STORAGE_VOLUME" >/dev/null \
  || fail "Docker volume storage tidak ditemukan: $STORAGE_VOLUME"
docker run --rm \
  -v "${STORAGE_VOLUME}:/data:ro" \
  alpine:3.20 \
  tar -C /data -czf - . > "$STORAGE_PLAIN"

[[ -s "$STORAGE_PLAIN" ]] || fail "backup storage kosong"
gzip -t "$STORAGE_PLAIN" || fail "arsip storage rusak"

docker volume inspect "$APP_MEDIA_VOLUME" >/dev/null \
  || fail "Docker volume app media tidak ditemukan: $APP_MEDIA_VOLUME"
docker run --rm \
  -v "${APP_MEDIA_VOLUME}:/data:ro" \
  alpine:3.20 \
  tar -C /data -czf - . > "$MEDIA_PLAIN"

[[ -s "$MEDIA_PLAIN" ]] || fail "backup app media kosong"
gzip -t "$MEDIA_PLAIN" || fail "arsip app media rusak"

encrypt_file() {
  local source_file="$1"
  local output_file="$2"
  printf '%s' "$BACKUP_PASSPHRASE" | gpg \
    --batch \
    --yes \
    --pinentry-mode loopback \
    --passphrase-fd 0 \
    --symmetric \
    --cipher-algo AES256 \
    --output "$output_file" \
    "$source_file"
  [[ -s "$output_file" ]] || fail "hasil enkripsi kosong: $output_file"
  sha256sum "$output_file" > "${output_file}.sha256"
}

encrypt_file "$DB_PLAIN" "$DB_ENCRYPTED"
encrypt_file "$STORAGE_PLAIN" "$STORAGE_ENCRYPTED"
encrypt_file "$MEDIA_PLAIN" "$MEDIA_ENCRYPTED"

AWS_ARGS=(--region "$S3_REGION")
if [[ -n "$S3_ENDPOINT" ]]; then
  AWS_ARGS+=(--endpoint-url "$S3_ENDPOINT")
fi

upload_file() {
  local file="$1"
  local destination="s3://${S3_BUCKET}/${S3_PREFIX}/$(basename "$file")"
  aws s3 cp "$file" "$destination" "${AWS_ARGS[@]}" --only-show-errors
  aws s3api head-object \
    --bucket "$S3_BUCKET" \
    --key "${S3_PREFIX}/$(basename "$file")" \
    "${AWS_ARGS[@]}" >/dev/null
}

for file in \
  "$DB_ENCRYPTED" \
  "${DB_ENCRYPTED}.sha256" \
  "$STORAGE_ENCRYPTED" \
  "${STORAGE_ENCRYPTED}.sha256" \
  "$MEDIA_ENCRYPTED" \
  "${MEDIA_ENCRYPTED}.sha256"
do
  upload_file "$file"
done

find "$BACKUP_DIR" \
  -type f \
  \( -name 'midsite-db-*.gpg' -o -name 'midsite-db-*.gpg.sha256' \
     -o -name 'midsite-storage-*.gpg' -o -name 'midsite-storage-*.gpg.sha256' \
     -o -name 'midsite-app-media-*.gpg' -o -name 'midsite-app-media-*.gpg.sha256' \) \
  -mtime "+${RETENTION_DAYS}" \
  -delete

echo "[$(date -u --iso-8601=seconds)] Backup terenkripsi dan offsite berhasil"
