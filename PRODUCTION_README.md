# HoxBox IPTV Platform - Production Deployment Guide

## Architecture Overview

```
apps/mobile/          -> React Native (Expo SDK 54) mobile app
apps/android-app/     -> Pre-existing Android native project (reference)
services/api/Backend/ -> NestJS backend API
web/dashboard/        -> Next.js 14 admin dashboard
```

## Prerequisites

- Node.js >= 20.0.0
- npm >= 10.0.0
- Docker & Docker Compose
- Android SDK (API 35) for APK builds
- Java 17 (OpenJDK)

## Quick Start

### 1. Environment Setup

```bash
# Copy environment files
cp .env.example .env
cp services/api/Backend/.env.example services/api/Backend/.env
cp web/dashboard/.env.example web/dashboard/.env
cp apps/mobile/.env.production.example apps/mobile/.env.production
```

Fill in all required values in each `.env` file.

### 2. Backend Deployment (Docker)

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d

# Run database migrations
docker exec hoxbox-api npx prisma migrate deploy --schema=src/prisma/schema.prisma

# Seed initial data (optional)
docker exec hoxbox-api npx prisma db seed
```

### 3. Dashboard Deployment

```bash
cd web/dashboard
npm install
npm run build
npm start
```

### 4. Mobile App (Android APK)

The pre-built APK is included at: `release/HoxBox-v1.0.0-release.apk`

To rebuild:
```bash
cd apps/mobile
npm install
npx expo prebuild --platform android --clean
cd android
./gradlew assembleRelease -x lintVitalAnalyzeRelease -x lintVitalReportRelease -x lintVitalRelease
```

APK output: `android/app/build/outputs/apk/release/app-release.apk`

## Production Security Checklist

- [ ] Generate unique JWT_SECRET and JWT_REFRESH_SECRET (min 64 chars)
- [ ] Set strong POSTGRES_PASSWORD and REDIS_PASSWORD
- [ ] Configure SSL/TLS certificates for all domains
- [ ] Set certificate pinning hashes (CERT_PIN_* variables)
- [ ] Generate production signing keystore for APK
- [ ] Enable HTTPS-only for API_BASE_URL
- [ ] Configure CORS_ORIGINS to production domains only
- [ ] Set up Sentry DSN for error tracking
- [ ] Review and enable WAF rules

## Production Signing (APK)

For Google Play Store release, generate a release keystore:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore hoxbox-release.keystore \
  -alias hoxbox -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass YOUR_STORE_PASSWORD -keypass YOUR_KEY_PASSWORD
```

Then update `android/app/build.gradle` signingConfigs to use the release keystore.

## Services & Ports

| Service    | Port | Description           |
|------------|------|-----------------------|
| API        | 3000 | NestJS Backend        |
| Dashboard  | 3001 | Next.js Admin Panel   |
| PostgreSQL | 5432 | Database              |
| Redis      | 6379 | Cache & Sessions      |

## Database Schema

The Prisma schema is at `services/api/Backend/src/prisma/schema.prisma`.
Key models: User, Series, Episode, Transaction, Authentication, AuditLog.

## Monitoring

- Health check endpoint: `GET /health`
- Docker health checks configured in docker-compose.prod.yml
- Sentry integration available (set SENTRY_DSN)
