#!/bin/bash
# HOXBOX IPTV - Redis Backup Script
# Usage: ./backup-redis.sh [environment]

set -euo pipefail

ENV="${1:-production}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="${BACKUP_PATH:-/backups/redis}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

if [ -f .env ]; then
    source .env
fi

: "${REDIS_HOST:?REDIS_HOST environment variable is required}"
: "${REDIS_PORT:?REDIS_PORT environment variable is required}"

mkdir -p "$BACKUP_DIR"

BACKUP_FILE="${BACKUP_DIR}/redis_${ENV}_${TIMESTAMP}.rdb"

echo "[$(date +'%Y-%m-%d %H:%M:%S')] Starting Redis backup for ${ENV}..."

# Trigger BGSAVE
redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" -a "${REDIS_PASSWORD:-}" --no-auth-warning BGSAVE

# Wait for BGSAVE to complete
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Waiting for BGSAVE to complete..."
while [ "$(redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" -a "${REDIS_PASSWORD:-}" --no-auth-warning LASTSAVE)" = "$(redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" -a "${REDIS_PASSWORD:-}" --no-auth-warning LASTSAVE)" ]; do
    sleep 1
done

# Copy the RDB file
REDIS_DATA_DIR="${REDIS_DATA_DIR:-/data}"
cp "${REDIS_DATA_DIR}/dump.rdb" "$BACKUP_FILE" 2>/dev/null || {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: Could not copy RDB file directly. Using redis-cli --rdb fallback."
    redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" -a "${REDIS_PASSWORD:-}" --no-auth-warning --rdb "$BACKUP_FILE"
}

BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Redis backup completed: $BACKUP_FILE ($BACKUP_SIZE)"

# Upload to S3
if [ -n "${S3_BUCKET:-}" ]; then
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] Uploading to S3..."
    aws s3 cp "$BACKUP_FILE" "s3://${S3_BUCKET}/backups/redis/${ENV}/" \
        --storage-class STANDARD_IA --only-show-errors
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] S3 upload completed."
fi

# Cleanup
find "$BACKUP_DIR" -name "*.rdb" -type f -mtime +$RETENTION_DAYS -delete
echo "[$(date +'%Y-%m-%d %H:%M:%S')] Redis backup process completed successfully."
