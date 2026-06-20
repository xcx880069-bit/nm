#!/bin/bash
# HOXBOX IPTV - Health Check Script
# Usage: ./health-check.sh [api_url]
# Default: http://localhost:3000

set -euo pipefail

API_URL="${1:-http://localhost:3000}"
FAIL_COUNT=0

check_service() {
    local name="$1"
    local url="$2"
    local expected_status="${3:-200}"
    
    echo -n "Checking $name ... "
    
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$url" 2>/dev/null) || HTTP_CODE="000"
    
    if [ "$HTTP_CODE" = "$expected_status" ]; then
        echo "OK ($HTTP_CODE)"
    else
        echo "FAIL (expected: $expected_status, got: $HTTP_CODE)"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
}

echo "========================================="
echo "HOXBOX IPTV Health Check"
echo "API URL: $API_URL"
echo "Timestamp: $(date +'%Y-%m-%d %H:%M:%S')"
echo "========================================="
echo ""

# API Health
check_service "API Health" "$API_URL/health" "200"
check_service "API Metrics" "$API_URL/metrics" "200"

# Nginx (if running locally)
check_service "Nginx" "http://localhost:80/health" "200"

# PostgreSQL
echo -n "Checking PostgreSQL ... "
if pg_isready -h "${DB_HOST:-localhost}" -p "${DB_PORT:-5432}" -U "${POSTGRES_USER:-postgres}" >/dev/null 2>&1; then
    echo "OK"
else
    echo "FAIL (connection refused or timeout)"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# Redis
echo -n "Checking Redis ... "
if redis-cli -h "${REDIS_HOST:-localhost}" -p "${REDIS_PORT:-6379}" -a "${REDIS_PASSWORD:-}" --no-auth-warning PING 2>/dev/null | grep -q PONG; then
    echo "OK"
else
    echo "FAIL"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

echo ""
echo "========================================="
if [ $FAIL_COUNT -eq 0 ]; then
    echo "Result: ALL CHECKS PASSED"
    exit 0
else
    echo "Result: $FAIL_COUNT CHECK(S) FAILED"
    exit 1
fi
