# 🎬 HOXBOX IPTV Platform

<div align="center">

![HOXBOX Logo](https://hoxbox.com/logo.png)

**منصة IPTV متكاملة مع نظام أمان متقدم**

[🌐 الموقع](https://hoxbox.com) • [📱 التطبيق](https://hoxbox.com/app) • [📊 لوحة التحكم](https://dashboard.hoxbox.com)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

</div>

---

## 📋 الفهرس

- [🎯 نظرة عامة](#-نظرة-عامة)
- [🏗️ البنية التقنية](#️-البنية-التقنية)
- [🚀 البدء السريع](#-البدء-السريع)
- [📁 هيكل المشروع](#-هيكل-المشروع)
- [🔐 الأمان](#-الأمان)
- [🧪 الاختبارات](#-الاختبارات)
- [🚀 النشر](#-النشر)
- [📈 API](#-api)
- [🤝 المساهمة](#-المساهمة)
- [📄 الرخصة](#-الرخصة)

---

## 🎯 نظرة عامة

HOXBOX هي منصة IPTV متكاملة تتضمن:

- 📱 **تطبيق Mobile** - React Native/Expo للأجهزة الذكية
- 🖥️ **لوحة تحكم** - Next.js للادارة
- ⚙️ **Backend API** - NestJS مع Prisma
- 🔐 **نظام أمان متقدم** - Certificate Pinning, OTP, Fraud Detection

---

## 🏗️ البنية التقنية

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                            │
├─────────────────────────┬─────────────────────────────────┤
│   📱 Mobile App         │   🖥️ Dashboard                 │
│   - React Native        │   - Next.js 14                  │
│   - Expo SDK 52         │   - TypeScript                  │
│   - React Navigation    │   - Tailwind CSS                 │
│   - Zustand (State)     │   - Recharts                    │
└─────────────────────────┴─────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Backend API                            │
│   - NestJS 10          - Prisma ORM                        │
│   - PostgreSQL         - Redis Cache                       │
│   - JWT Auth           - WebSocket                         │
│   - Rate Limiting      - Swagger Docs                      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Infrastructure                           │
│   - Docker             - PostgreSQL                         │
│   - Redis              - Nginx                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 البدء السريع

### 1. استنساخ المشروع

```bash
git clone https://github.com/your-org/hoxbox.git
cd hoxbox
```

### 2. Backend

```bash
cd services/api/Backend

# تثبيت dependencies
npm install

# نسخ ملف البيئة
cp .env.example .env

# تشغيل PostgreSQL و Redis
docker-compose up -d postgres redis

# تشغيل Migrations
npx prisma migrate dev

# تشغيل في وضع التطوير
npm run start:dev
```

### 3. Dashboard

```bash
cd web/dashboard

# تثبيت dependencies
npm install

# تشغيل في وضع التطوير
npm run dev
```

### 4. Mobile

```bash
cd apps/mobile

# تثبيت dependencies
npm install

# تشغيل Expo
npm start
```

### 5. Docker (Production)

```bash
# نسخ ملف البيئة
cp .env.example .env

# تعديل المتغيرات
nano .env

# تشغيل جميع الخدمات
docker-compose up -d
```

---

## 📁 هيكل المشروع

```
hoxbox/
├── apps/
│   ├── mobile/                 # تطبيق React Native
│   │   ├── app/              # شاشات التطبيق
│   │   │   ├── (tabs)/      # تبويبات الرئيسية
│   │   │   ├── auth/         # شاشات تسجيل الدخول
│   │   │   └── ...
│   │   ├── src/
│   │   │   ├── api/         # API Client
│   │   │   ├── components/  # مكونات UI
│   │   │   ├── features/     # Features (auth, etc)
│   │   │   ├── services/     # Services
│   │   │   ├── security/     # Certificate Pinning
│   │   │   └── __tests__/   # اختبارات
│   │   ├── e2e/             # اختبارات E2E
│   │   └── package.json
│   │
│   ├── android-app/          # Android Native (Expo prebuild)
│   │
│   └── ios/                  # iOS Native (Expo prebuild)
│
├── services/
│   └── api/
│       └── Backend/         # NestJS API
│           ├── src/
│           │   ├── auth/     # المصادقة
│           │   ├── users/    # المستخدمين
│           │   ├── series/  # المسلسلات
│           │   ├── episodes/ # الحلقات
│           │   ├── coins/    # نظام العملات
│           │   ├── notifications/ # الإشعارات
│           │   ├── fraud-detection/ # كشف الاحتيال
│           │   ├── common/   # Common (guards, middleware)
│           │   │   ├── guards/
│           │   │   ├── middleware/
│           │   │   └── services/
│           │   └── __tests__/ # اختبارات
│           ├── prisma/
│           │   ├── schema.prisma
│           │   └── migrations/
│           ├── Dockerfile
│           └── package.json
│
├── web/
│   └── dashboard/            # لوحة التحكم
│       ├── src/
│       │   ├── app/
│       │   │   ├── (dashboard)/ # صفحات لوحة التحكم
│       │   │   └── marketing/  # صفحة التسويق
│       │   ├── components/
│       │   └── __tests__/
│       ├── Dockerfile
│       └── package.json
│
├── docker-compose.yml        # Docker Compose
├── .github/
│   └── workflows/           # GitHub Actions
│
└── README.md
```

---

## 🔐 الأمان

### الميزات المنفذة

| الميزة | الحالة | الوصف |
|--------|--------|--------|
| JWT Authentication | ✅ | المصادقة عبر JWT |
| OTP Verification | ✅ | التحقق برقم الهاتف |
| Certificate Pinning | ✅ | تثبيت الشهادات SSL |
| Rate Limiting | ✅ | تحديد عدد الطلبات |
| Fraud Detection | ✅ | كشف أنشطة الاحتيال |
| Input Validation | ✅ | التحقق من المدخلات |
| Password Hashing | ✅ | تشفير كلمات المرور |
| Role-based Access | ✅ | صلاحيات الأدوار |
| IP Blocking | ✅ | حظر عناوين IP |
| VPN Detection | ✅ | كشف VPN/Proxy |

### متغيرات البيئة المطلوبة

```env
# Backend
JWT_SECRET=your-super-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
DATABASE_URL=postgresql://...

# Mobile
EXPO_PUBLIC_API_URL=https://api.hoxbox.com

# Dashboard
NEXTAUTH_SECRET=your-nextauth-secret
```

---

## 🧪 الاختبارات

### تشغيل الاختبارات

```bash
# Backend
cd services/api/Backend
npm run test
npm run test:cov

# Dashboard
cd web/dashboard
npm run test

# Mobile
cd apps/mobile
npm run test
```

### أنواع الاختبارات

| النوع | الموقع | الوصف |
|-------|--------|-------|
| Unit Tests | `src/__tests__/` | اختبارات الوحدات |
| Integration Tests | `src/__tests__/` | اختبارات التكامل |
| E2E Tests | `e2e/` | اختبارات النهاية |
| Performance Tests | `src/__tests__/performance` | اختبارات الأداء |

### تغطية الاختبارات

```
Backend:  ~55%
Dashboard: ~40%
Mobile:   ~35%
```

---

## 🚀 النشر

### GitHub Actions

 يتم تشغيل CI/CD تلقائياً عند كل push:

- **Backend CI**: Lint → Test → Build → Docker → Deploy
- **Dashboard CI**: Lint → Test → Build → Vercel
- **Mobile CI**: Lint → Test → Build Web → Build Android/iOS

### متغيرات GitHub Secrets المطلوبة

```env
# Docker
DOCKERHUB_USERNAME
DOCKERHUB_TOKEN

# Server
SERVER_HOST
SERVER_USER
SERVER_SSH_KEY

# Vercel
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID

# Expo
EXPO_TOKEN
```

### خطوات النشر اليدوي

```bash
# 1. Build Docker image
docker build -t hoxbox-backend ./services/api/Backend

# 2. Push to registry
docker push your-registry/hoxbox-backend:latest

# 3. Pull on server
ssh user@server
docker pull your-registry/hoxbox-backend:latest

# 4. Restart service
docker-compose up -d backend
```

---

## 📈 API

### Base URL

```
Production: https://api.hoxbox.com/api
Staging:    https://staging-api.hoxbox.com/api
Local:      http://localhost:3000/api
```

### Authentication

```bash
# تسجيل الدخول
POST /auth/login
{
  "email": "user@example.com",
  "password": "password123"
}

# تسجيل
POST /auth/register
{
  "email": "user@example.com",
  "username": "username",
  "password": "password123",
  "phone": "+201001234567"
}

# OTP
POST /auth/otp/send
POST /auth/otp/verify
```

### Series

```bash
GET  /series              # قائمة المسلسلات
GET  /series/:id          # تفاصيل مسلسل
GET  /series/featured     # المسلسلات المميزة
GET  /series/search?q=    # البحث
```

### Users

```bash
GET    /users/profile      # الملف الشخصي
PATCH  /users/profile      # تحديث الملف
POST   /users/change-password
GET    /users/watchlist    # قائمة المشاهدة
```

### Coins

```bash
GET  /coins/balance        # رصيد العملات
POST /coins/daily-bonus    # المكافأة اليومية
GET  /coins/history        # سجل المعاملات
```

### Full API Documentation

 قم بزيارة `/api/docs` للاطلاع على التوثيق الكامل

---

## 🤝 المساهمة

نرحب بمساهماتكم! يرجى قراءة [CONTRIBUTING.md](./CONTRIBUTING.md) للمزيد من التفاصيل.

### خطوات المساهمة

1. Fork المشروع
2. إنشاء branch للميزة (`git checkout -b feature/amazing`)
3. Commit التغييرات (`git commit -m 'Add amazing feature'`)
4. Push للbranch (`git push origin feature/amazing`)
5. فتح Pull Request

---

## 📄 الرخصة

هذا المشروع مرخص بموجب [MIT License](LICENSE).

---

## 👥 الفريق

- **المطور الرئيسي**: HOXBOX Team
- **البريد الإلكتروني**: dev@hoxbox.com
- **الموقع**: https://hoxbox.com

---

<div align="center">

**صُنع بـ ❤️ للوطن العربي**

</div>
