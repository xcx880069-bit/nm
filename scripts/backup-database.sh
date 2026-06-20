#!/bin/bash
# HOXBOX IPTV - Database Backup Script
# Usage: ./backup-database.sh [environment]
# Environments: production, staging (default: production)

set -euo pipefail

ENV="${1:-production}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="${BACKUP_PATH:-/backups/database}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

# Load environment variables
if [ -f .env ]; then
    source .env
fi

: "${DATABASE_URL:?DATABASE_URL environment variable is required}"
: "${POSTGRES_USER:?POSTGRES_USER environment variable is required}"
: "${POSTGRES_DB:?POSTGRES_DB environment variable is required}"

DB_HOST=$(echo "$DATABASE_URL" | sed -n 's/.*@\([^:\/]*\).*/\1/p')
DB_PORT=$(echo "$DATABASE_URL" | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')

mkdir -p "$BACKUP_DIR"

BACKUP_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${ENV}_${TIMESTAMP}.sql.gz"

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Starting database backup for ${ENV}..."

pg_dump \
    -h "${DB_HOST:-localhost}" \
    -p "${DB_PORT:-5432}" \
    -U "$POSTGRES_USER" \
    -d "$POSTGRES_DB" \
    --no-owner \
    --no-privileges \
    --clean \
    --if-exists \
    | gzip > "$BACKUP_FILE"

BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Backup completed: $BACKUP_FILE ($BACKUP_SIZE)"

# Verify backup integrity
if gzip -t "$BACKUP_FILE" 2>/dev/null; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Backup integrity verified."
else
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: Backup integrity check FAILED!"
    exit 1
fi

# Upload to S3 if configured
if [ -n "${S3_BUCKET:-}" ]; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Uploading to S3..."
    aws s3 cp "$BACKUP_FILE" "s3://${S3_BUCKET}/backups/database/${ENV}/" \
        --storage-class STANDARD_IA \
        --only-show-errors
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] S3 upload completed."
fi

# Cleanup old backups
find "$BACKUP_DIR" -name "*.sql.gz" -type f -mtime +$RETENTION_DAYS -delete
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Cleaned up backups older than ${RETENTION_DAYS} days."

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Database backup process completed successfully."
