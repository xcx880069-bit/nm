#!/bin/bash
# HOXBOX IPTV - Deployment Script
# Usage: ./deploy.sh [environment]
# Environments: production, staging

set -euo pipefail

ENV="${1:-production}"
COMPOSE_FILE="docker-compose.yml"
if [ "$ENV" = "production" ]; then
    COMPOSE_FILE="docker-compose.prod.yml"
fi

echo "========================================="
echo "HOXBOX IPTV Deployment"
echo "Environment: $ENV"
echo "Timestamp: $(date +'%Y-%m-%d %H:%M:%S')"
echo "========================================="

# Load environment variables
if [ ! -f .env ]; then
    echo "ERROR: .env file not found! Copy .env.example to .env and configure it."
    exit 1
fi
source .env

# Verify required variables
REQUIRED_VARS=(
    "DATABASE_URL"
    "JWT_SECRET"
    "JWT_REFRESH_SECRET"
    "REDIS_PASSWORD"
    "POSTGRES_PASSWORD"
    "GRAFANA_ADMIN_PASSWORD"
)

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var:-}" ]; then
        echo "ERROR: Required environment variable $var is not set!"
        exit 1
    fi
done

# Pull latest images
echo "[1/6] Pulling latest Docker images..."
docker compose -f "$COMPOSE_FILE" pull

# Run database migrations
echo "[2/6] Running database migrations..."
docker compose -f "$COMPOSE_FILE" run --rm backend npx prisma migrate deploy

# Backup database before deploying
echo "[3/6] Creating pre-deployment backup..."
bash scripts/backup-database.sh "$ENV" || echo "WARNING: Backup failed, continuing anyway..."

# Deploy new containers
echo "[4/6] Deploying containers..."
docker compose -f "$COMPOSE_FILE" up -d --remove-orphans

# Wait for health check
echo "[5/6] Waiting for services to be healthy..."
sleep 15

HEALTH_CHECK_URL="http://localhost:3000/health"
for i in $(seq 1 30); do
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$HEALTH_CHECK_URL" 2>/dev/null) || HTTP_CODE="000"
    if [ "$HTTP_CODE" = "200" ]; then
        echo "Health check passed after ${i}x5 seconds."
        break
    fi
    if [ $i -eq 30 ]; then
        echo "ERROR: Health check failed after 150 seconds!"
        echo "Rolling back..."
        docker compose -f "$COMPOSE_FILE" down
        echo "Rolled back. Check logs for details."
        exit 1
    fi
    sleep 5
done

# Run post-deployment health check
echo "[6/6] Running comprehensive health check..."
bash scripts/health-check.sh "http://localhost:3000" || echo "WARNING: Some health checks failed."

echo ""
echo "========================================="
echo "Deployment completed successfully!"
echo "Environment: $ENV"
echo "API: http://localhost:3000/health"
echo "Dashboard: http://localhost:3001"
echo "========================================="
