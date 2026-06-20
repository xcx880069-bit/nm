#!/bin/bash
# ===========================================
# HOXBOX - Let's Encrypt SSL Certificate Setup
# ===========================================
# Run this script on the server to obtain SSL certificates
# Requires: certbot, docker-compose

set -euo pipefail

DOMAIN="${1:-api.hoxbox.app}"
EMAIL="${2:-admin@hoxbox.app}"
SSL_DIR="$(dirname "$0")/../ssl"

echo "=== HOXBOX SSL Certificate Setup ==="
echo "Domain: $DOMAIN"
echo "Email: $EMAIL"

# Create SSL directory
mkdir -p "$SSL_DIR"

# Check if certbot is installed
if ! command -v certbot &> /dev/null; then
    echo "Installing certbot..."
    apt-get update && apt-get install -y certbot
fi

# Obtain certificate (standalone mode - stop nginx first)
echo "Stopping nginx for certificate verification..."
docker-compose -f "$(dirname "$0")/../docker-compose.yml" stop nginx 2>/dev/null || true

echo "Obtaining certificate..."
certbot certonly \
    --standalone \
    --agree-tos \
    --no-eff-email \
    --email "$EMAIL" \
    -d "$DOMAIN"

# Copy certificates
echo "Copying certificates to $SSL_DIR..."
cp "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" "$SSL_DIR/fullchain.pem"
cp "/etc/letsencrypt/live/$DOMAIN/privkey.pem" "$SSL_DIR/privkey.pem"
cp "/etc/letsencrypt/live/$DOMAIN/chain.pem" "$SSL_DIR/chain.pem"

# Set permissions
chmod 600 "$SSL_DIR/privkey.pem"
chmod 644 "$SSL_DIR/fullchain.pem" "$SSL_DIR/chain.pem"

# Restart nginx
echo "Starting nginx..."
docker-compose -f "$(dirname "$0")/../docker-compose.yml" start nginx

# Setup auto-renewal cron
echo "Setting up auto-renewal cron job..."
(crontab -l 2>/dev/null; echo "0 0,12 * * * certbot renew --quiet --deploy-hook 'cp /etc/letsencrypt/live/$DOMAIN/*.pem $SSL_DIR/ && docker-compose -f $(dirname "$0")/../docker-compose.yml restart nginx'") | crontab -

echo "=== SSL Setup Complete ==="
echo "Certificates will auto-renew via cron job."
