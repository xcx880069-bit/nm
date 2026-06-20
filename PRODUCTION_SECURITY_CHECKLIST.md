# 🔐 HOXBOX IPTV - Production Security Checklist

## BEFORE PRODUCTION DEPLOYMENT

### ⚠️ CRITICAL - Must Complete Before Launch

#### 1. Certificate Pinning Setup
```bash
# Generate certificate pins for each domain
# API Server
openssl s_client -servername api.hoxbox.app -connect api.hoxbox.app:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64

# CDN
openssl s_client -servername cdn.hoxbox.app -connect cdn.hoxbox.app:443 </dev/null 2>/dev/null | \
openssl x509 -pubkey -noout | \
openssl pkey -pubin -outform der | \
openssl dgst -sha256 -binary | \
base64
```

Update `apps/mobile/.env.production`:
```
CERT_PIN_API_PRIMARY=sha256/YOUR_GENERATED_HASH=
CERT_PIN_API_BACKUP=sha256/YOUR_BACKUP_HASH=
CERT_PIN_CDN_PRIMARY=sha256/YOUR_GENERATED_HASH=
```

#### 2. Environment Variables - Production

Create `apps/mobile/.env.production`:
```bash
# REQUIRED - Generate with: openssl rand -hex 32
EXPO_PUBLIC_JWT_SECRET=your-64-char-hex-secret
JWT_SECRET=your-64-char-hex-secret

# REQUIRED - From IPQualityScore.com
IP_QUALITY_SCORE_API_KEY=your-api-key

# REQUIRED - Certificate Pins (see step 1)
CERT_PIN_API_PRIMARY=sha256/...
CERT_PIN_API_BACKUP=sha256/...

# Environment
EXPO_PUBLIC_ENV=production
EXPO_PUBLIC_API_URL=https://api.hoxbox.app
```

Create `services/api/Backend/.env.production`:
```bash
NODE_ENV=production

# REQUIRED - Generate with: openssl rand -hex 32
JWT_SECRET=your-64-char-hex-secret
JWT_REFRESH_SECRET=your-64-char-hex-secret

# Database (Production)
DATABASE_URL=postgresql://user:password@prod-host:5432/hoxbox

# Redis (Production)
REDIS_URL=redis://prod-redis:6379
REDIS_PASSWORD=your-redis-password

# Monitoring
SENTRY_DSN=https://xxx@sentry.io/xxx
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/xxx
DATADOG_API_KEY=your-datadog-key

# VPN Detection
IP_QUALITY_SCORE_API_KEY=your-api-key
```

#### 3. Secrets Management Setup

**Option A: HashiCorp Vault (Recommended)**
```bash
# Install Vault
brew install vault

# Initialize
vault operator init

# Enable secrets engine
vault secrets enable -path=hoxbox kv-v2

# Store secrets
vault kv put hoxbox/production \
  JWT_SECRET="your-production-jwt-secret" \
  DATABASE_URL="postgresql://..." \
  SENTRY_DSN="https://..."
```

**Option B: AWS Secrets Manager**
```bash
aws secretsmanager create-secret \
  --name hoxbox/production/JWT_SECRET \
  --secret-string "your-jwt-secret"
```

---

### 🚨 SECURITY VERIFICATION CHECKLIST

| Item | Status | Evidence |
|------|--------|----------|
| [ ] Certificate Pins configured | ⏳ | Hash added to .env |
| [ ] No .env files in repo | ✅ | .gitignore configured |
| [ ] JWT secrets rotated | ⏳ | New secrets generated |
| [ ] DB password changed | ⏳ | Production DB credentials |
| [ ] Redis password set | ⏳ | Production Redis credentials |
| [ ] Sentry DSN configured | ⏳ | Sentry project created |
| [ ] Slack webhook configured | ⏳ | Slack channel created |
| [ ] Datadog configured | ⏳ | Datadog project created |
| [ ] IPQualityScore API key | ⏳ | Account created |
| [ ] DRM licenses configured | ⏳ | Widevine/FairPlay set up |

---

### 🔒 SECURITY CONFIGURATION

#### WAF Rules (Cloudflare)
1. Enable Cloudflare Pro/Business plan
2. Import WAF rules from `services/api/Backend/src/common/waf/waf-config.ts`
3. Enable Bot Management
4. Enable Rate Limiting
5. Enable DDoS Protection

#### SSL/TLS
- Force HTTPS redirect
- Enable TLS 1.2+
- Disable TLS 1.0/1.1
- Enable HSTS

#### Database Security
```sql
-- Enable SSL for PostgreSQL
ALTER SYSTEM SET ssl = on;
ALTER SYSTEM SET ssl_cert_file = '/path/to/server.crt';
ALTER SYSTEM SET ssl_key_file = '/path/to/server.key';

-- Enable row-level security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
```

#### Redis Security
```bash
# Require authentication
requirepass your-redis-password

# Disable dangerous commands
rename-command FLUSHALL ""
rename-command FLUSHDB ""
rename-command DEBUG ""
```

---

### 📊 MONITORING SETUP

#### Sentry
1. Create project at sentry.io
2. Add DSN to environment
3. Configure alert rules:
   - New issue: Immediate notification
   - Error spike: Alert after 10 errors/minute
   - Performance degradation: Alert if p95 > 1s

#### Datadog
1. Create account at datadoghq.com
2. Install agent on servers
3. Configure dashboards:
   - API Performance
   - Error Rates
   - Security Events
4. Set up alerts:
   - CPU > 80%
   - Memory > 85%
   - Error rate > 1%

#### Slack Alerts
- Create #security-alerts channel
- Add webhook to Sentry/Datadog
- Configure alert rules in Sentry

---

### 🧪 LOAD TESTING

Run load tests before launch:
```bash
# Install k6
brew install k6

# Run tests
k6 run test/load/auth-load.spec.ts
k6 run test/load/payment-load.spec.ts
k6 run test/load/search-load.spec.ts
```

Targets:
- Auth: 1000 concurrent users, p95 < 500ms
- Search: 500 concurrent users, p95 < 300ms
- Payment: 100 concurrent users, p95 < 1000ms

---

### 🔴 PENETRATION TESTING

**Before Launch:**
1. Hire third-party pentester
2. Run OWASP Top 10 tests
3. Test authentication flows
4. Test payment flows
5. Test API endpoints

**Required Tests:**
- SQL Injection
- XSS
- CSRF
- Authentication bypass
- Authorization flaws
- Rate limiting

---

### ✅ PRE-LAUNCH SIGN-OFF

```
╔══════════════════════════════════════════════════════════════════════╗
║                         HOXBOX IPTV                                   ║
║                    PRODUCTION LAUNCH CHECKLIST                       ║
╠══════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║  SECURITY CONFIGURATION                                              ║
║  ☐ Certificate Pins Configured                                      ║
║  ☐ Secrets in Vault/KMS                                             ║
║  ☐ No .env files in repository                                       ║
║  ☐ WAF Rules Active                                                 ║
║  ☐ SSL/TLS Hardened                                                 ║
║                                                                      ║
║  MONITORING                                                          ║
║  ☐ Sentry Configured                                                ║
║  ☐ Datadog Configured                                                ║
║  ☐ Slack Alerts Active                                              ║
║  ☐ Security Dashboard Created                                        ║
║                                                                      ║
║  COMPLIANCE                                                          ║
║  ☐ Penetration Test Completed                                        ║
║  ☐ Security Report Generated                                         ║
║  ☐ GDPR Compliance Checked                                          ║
║  ☐ Terms of Service Published                                       ║
║  ☐ Privacy Policy Published                                         ║
║                                                                      ║
║  SIGNATURES                                                          ║
║  Security Lead: ________________________  Date: __________            ║
║  CTO: ________________________  Date: __________                      ║
║                                                                      ║
║  ☐ APPROVED FOR PRODUCTION LAUNCH                                   ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

### 📞 INCIDENT RESPONSE

| Severity | Response Time | Contact |
|----------|--------------|---------|
| Critical (Data Breach) | 15 min | security@hoxbox.app |
| High (Service Down) | 1 hour | oncall@hoxbox.app |
| Medium (Performance) | 4 hours | team-lead@hoxbox.app |
| Low (Minor Issue) | 24 hours | dev-team@hoxbox.app |

**Incident Response Steps:**
1. Contain - Stop the bleeding
2. Investigate - Find root cause
3. Eradicate - Remove threat
4. Recover - Restore service
5. Document - Write post-mortem

---

## 📞 Support

For security issues: **security@hoxbox.app**

**Last Updated:** 2026-06-20  
**Document Version:** 1.0
