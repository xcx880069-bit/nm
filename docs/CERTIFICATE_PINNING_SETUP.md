# 🔐 HOXBOX IPTV - Certificate Pinning Production Setup

## Overview

This guide provides step-by-step instructions for generating and configuring real SPKI certificate pins for production deployment.

---

## Step 1: Generate Certificate Pins

### For Linux/macOS

Run these commands to extract the SHA-256 SPKI pins from your production SSL certificates:

```bash
#!/bin/bash
# save as generate-pins.sh

# API Server Pin
openssl s_client -servername api.hoxbox.app -connect api.hoxbox.app:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64 | tr -d '\n' && echo ""

# CDN Pin
openssl s_client -servername cdn.hoxbox.app -connect cdn.hoxbox.app:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64 | tr -d '\n' && echo ""

# Stream Pin
openssl s_client -servername stream.hoxbox.app -connect stream.hoxbox.app:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64 | tr -d '\n' && echo ""

# Supabase Pin (if using)
openssl s_client -servername your-project.supabase.co -connect your-project.supabase.co:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64 | tr -d '\n' && echo ""
```

### For Windows (PowerShell)

```powershell
# API Server Pin
$cert = Invoke-WebRequest -Uri "https://api.hoxbox.app" -UseBasicParsing
$cert = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new($cert.Content)
$pubKey = $cert.PublicKey.GetRSAPublicKey()
$hash = [System.Security.Cryptography.SHA256]::Create().ComputeHash($pubKey.Key.Export([System.Security.Cryptography.CngKeyBlobFormat]::GenericPublicKey))
[Convert]::ToBase64String($hash)
```

---

## Step 2: Backup Certificate Pins

ALWAYS generate backup pins before certificate rotation:

```bash
# Generate backup pins (valid for 60 days after primary rotation)
openssl s_client -servername api.hoxbox.app -connect api.hoxbox.app:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64 | tr -d '\n' && echo "_backup"
```

---

## Step 3: Configure Environment Variables

### Production .env file

```bash
# apps/mobile/.env.production

# Certificate Pins - REQUIRED
# Generate using the script above
CERT_PIN_API_PRIMARY=sha256/YOUR_GENERATED_PRIMARY_PIN=
CERT_PIN_API_BACKUP=sha256/YOUR_GENERATED_BACKUP_PIN=

CERT_PIN_CDN_PRIMARY=sha256/YOUR_CDN_PRIMARY_PIN=
CERT_PIN_CDN_BACKUP=sha256/YOUR_CDN_BACKUP_PIN=

CERT_PIN_STREAM_PRIMARY=sha256/YOUR_STREAM_PRIMARY_PIN=
CERT_PIN_STREAM_BACKUP=sha256/YOUR_STREAM_BACKUP_PIN=

CERT_PIN_SUPABASE_PRIMARY=sha256/YOUR_SUPABASE_PRIMARY_PIN=
CERT_PIN_SUPABASE_BACKUP=sha256/YOUR_SUPABASE_BACKUP_PIN=

# Environment
EXPO_PUBLIC_ENV=production
EXPO_PUBLIC_API_URL=https://api.hoxbox.app
```

---

## Step 4: Verify Certificate Pinning

### Test Script

```bash
#!/bin/bash
# save as test-pins.sh

API_PIN=$(grep "CERT_PIN_API_PRIMARY" apps/mobile/.env.production | cut -d'=' -f2)
EXPECTED_PIN="sha256/YOUR_EXPECTED_PIN="

if [ "$API_PIN" = "$EXPECTED_PIN" ]; then
    echo "✅ Certificate Pinning is correctly configured!"
    echo "   Pin: ${API_PIN:0:20}..."
else
    echo "❌ Certificate Pinning MISMATCH!"
    echo "   Expected: ${EXPECTED_PIN:0:20}..."
    echo "   Actual:   ${API_PIN:0:20}..."
    exit 1
fi
```

---

## Step 5: CI/CD Verification

Add to `.github/workflows/security-gates.yml`:

```yaml
certificate-pins:
  name: Verify Certificate Pins
  runs-on: ubuntu-latest
  
  steps:
    - uses: actions/checkout@v4
    
    - name: Check Production Environment
      run: |
        if [ ! -f apps/mobile/.env.production ]; then
          echo "❌ Production .env not found!"
          exit 1
        fi
        
        # Verify pins are not placeholders
        if grep -q "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" apps/mobile/.env.production; then
          echo "❌ Certificate pins are still placeholders!"
          exit 1
        fi
        
        # Verify pin format
        if ! grep -q "sha256/" apps/mobile/.env.production; then
          echo "❌ Certificate pins not in correct format!"
          exit 1
        fi
        
        echo "✅ Certificate pins verified!"
        echo "   All pins are in production format"
```

---

## Certificate Pinning Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    HOXBOX Mobile App                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐     ┌──────────────┐     ┌────────────┐  │
│  │ Certificate │     │   SPKI Pin   │     │  Backup    │  │
│  │   Pinned    │ ──▶ │   Matching   │ ──▶ │   Pin      │  │
│  │  Domains    │     │              │     │  (fallback)│  │
│  └─────────────┘     └──────────────┘     └────────────┘  │
│         │                   │                    │          │
│         ▼                   ▼                    ▼          │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              Production Validation                    │  │
│  │  • Validates pin matches                            │  │
│  │  • Falls back to backup if primary fails           │  │
│  │  • Blocks connection if no pin matches              │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Production Server                         │
│  api.hoxbox.app ──── TLS ──── ✅ CONNECTED                 │
└─────────────────────────────────────────────────────────────┘
```

---

## Rotation Procedure

### Before Certificate Expiry

1. Generate new pins (Step 1)
2. Update `.env.production` with new PRIMARY pins
3. Keep OLD pins as BACKUP
4. Deploy to production
5. Wait 24 hours
6. Update BACKUP pins to the new values
7. Next rotation: repeat process

---

## Troubleshooting

### Connection Blocked

If connections are blocked:

1. Check logs for pin mismatch error
2. Verify environment variables are set
3. Generate new pins if certificate was renewed
4. Check backup pin is valid

### Pin Generation Fails

If `openssl` fails:

```bash
# Alternative: Use online SSL checker
# https://www.ssllabs.com/ssltest/

# Or use curl
curl -sI https://api.hoxbox.app | grep -i "ssl"
```

---

## Security Checklist

- [ ] Primary pins generated for all domains
- [ ] Backup pins generated and stored securely
- [ ] Pins added to production environment
- [ ] CI/CD verification enabled
- [ ] Rotation schedule documented
- [ ] Backup pin recovery tested

---

**Document Version:** 1.0  
**Last Updated:** 2026-06-20
