# API ARCHITECTURE — HOXBOX

**Date:** 2026-05-16  
**Stack:** Custom fetch-based ApiClient · TypeScript · Zod v4

---

## نظرة عامة

طبقة API مبنية على `fetch` الأصلي مع interceptors، retry مع exponential backoff، refresh token cycle، request cancellation، وZod schemas لكل response.

---

## 1. البنية العامة

```
src/api/
├── client.ts           ← ApiClient class + singleton
├── errorMapper.ts      ← Error types + normalization
├── schemas.ts          ← Zod schemas لكل API response
├── types.ts            ← TypeScript interfaces للـ DTOs
├── index.ts            ← Barrel exports
└── services/
    ├── auth.service.ts     ← Auth endpoints
    ├── series.service.ts   ← Series/Episode endpoints
    └── user.service.ts     ← User/Coins/Watch endpoints
```

---

## 2. ApiClient — الميزات

### 2.1 Interceptors
```typescript
// Request Interceptor
apiClient.addRequestInterceptor({
  onRequest: async (config) => {
    config.headers['X-Request-ID'] = uuid();
    return config;
  }
});

// Response Interceptor
apiClient.addResponseInterceptor({
  onResponse: async (data) => {
    return data?.data ?? data;  // unwrap envelope
  }
});
```

### 2.2 Auth Headers Management
```typescript
configure({
  getAccessToken: async () => {
    const tokens = await tokenManager.getTokens();
    if (!tokens) return null;
    if (tokenManager.isAccessTokenExpired(tokens.expiresAt)) return null;
    return tokens.accessToken;
  }
})
```

### 2.3 Refresh Token Cycle
```
Request → 401
    │
    ├─ isRefreshing?
    │       └─ انضم لـ refreshQueue (لا طلب مكرر)
    │
    ├─ POST /auth/refresh
    │       ├─ نجاح → تحديث AccessToken + إعادة الطلب
    │       └─ فشل → clearTokens() + onAuthFailure()
    │
    └─ isRefreshing = false
```

### 2.4 Retry Strategy
```
محاولة 0 → فشل → انتظر 500ms + jitter
محاولة 1 → فشل → انتظر 1000ms + jitter
محاولة 2 → فشل → انتظر 2000ms + jitter
محاولة 3 → فشل → رمي الخطأ
```

**قواعد الـ Retry:**
- 4xx (إلا 429) → لا retry
- 5xx → retry
- Timeout → retry
- NetworkError → retry
- AbortError (يدوي) → لا retry

### 2.5 Request Cancellation
```typescript
// إلغاء طلب معيّن
apiClient.cancelRequest('GET:/series:12345');

// إلغاء جميع الطلبات
apiClient.cancelAll();
```

### 2.6 Request Timeout
- افتراضي: 15,000ms
- قابل للتخصيص لكل طلب عبر `{ timeout: 5000 }`
- AbortController يُلغى تلقائياً عند انتهاء المهلة

---

## 3. Error Handling

### 3.1 هيكل الأخطاء
```typescript
ApiError        // خطأ HTTP (4xx, 5xx)
NetworkError    // لا يوجد اتصال
TimeoutError    // انتهت المهلة
AuthError       // 401 + فشل refresh
```

### 3.2 Error Mapper
```typescript
const normalized = mapError(err);
// {
//   message: "...",
//   code: "TOKEN_EXPIRED",
//   status: 401,
//   isAuthError: true,
//   isNetworkError: false,
//   isTimeout: false,
//   isServerError: false,
//   isClientError: true
// }
```

---

## 4. Zod Schemas — Response Validation

كل service يتحقق من الـ response عبر Zod قبل إرجاعه:

```typescript
const parsed = SignInResponseSchema.safeParse(raw);
if (!parsed.success) {
  throw new Error("استجابة غير صالحة");
}
return parsed.data;
```

**Schemas المُعرَّفة:**

| Schema | الاستخدام |
|---|---|
| `TokenPairSchema` | access + refresh token |
| `AuthTokensSchema` | TokenPair + userId |
| `UserDTOSchema` | بيانات المستخدم |
| `SignInResponseSchema` | user + tokens |
| `SignUpResponseSchema` | user + tokens |
| `RefreshTokenResponseSchema` | accessToken + expiresAt |
| `SeriesSchema` | بيانات المسلسل |
| `EpisodeSchema` | بيانات الحلقة |
| `CoinTransactionSchema` | معاملة عملات |
| `WatchRecordSchema` | سجل مشاهدة |
| `ApiErrorSchema` | هيكل خطأ API |

---

## 5. Service Layer

### AuthService
| Method | Endpoint | Auth |
|---|---|---|
| `signIn(dto)` | POST /auth/sign-in | ❌ |
| `signUp(dto)` | POST /auth/sign-up | ❌ |
| `refreshTokens(token)` | POST /auth/refresh | ❌ |
| `signOut(token)` | POST /auth/sign-out | ✅ |
| `forgotPassword(dto)` | POST /auth/forgot-password | ❌ |
| `verifyOtp(dto)` | POST /auth/verify-otp | ❌ |
| `getProfile()` | GET /auth/me | ✅ |
| `deleteAccount()` | DELETE /auth/account | ✅ |

### SeriesService
| Method | Endpoint |
|---|---|
| `getAll()` | GET /series |
| `getById(id)` | GET /series/:id |
| `getEpisodes(id)` | GET /series/:id/episodes |
| `search(q)` | GET /series/search?q= |
| `unlockEpisode(id)` | POST /series/episodes/:id/unlock |

### UserService
| Method | Endpoint |
|---|---|
| `updateProfile(dto)` | PATCH /user/profile |
| `getCoinTransactions()` | GET /user/coins/transactions |
| `addCoins(amount, src)` | POST /user/coins/add |
| `spendCoins(amount, reason)` | POST /user/coins/spend |
| `recordWatch(dto)` | POST /user/watch-history |
| `toggleLike(id)` | POST /user/likes/:id/toggle |
| `submitRating(id, rating)` | POST /user/ratings/:id |

---

## 6. الاستخدام في React Query

```typescript
import { useQuery } from '@tanstack/react-query';
import { seriesService } from '@api/index';
import { ApiError } from '@api/client';
import { RetryView } from '@components/RetryView';

function SeriesScreen({ id }: { id: string }) {
  const { data, error, refetch } = useQuery({
    queryKey: ['series', id],
    queryFn: () => seriesService.getById(id),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status < 500) return false;
      return failureCount < 3;
    }
  });

  if (error) return <RetryView error={error} onRetry={refetch} />;
  return <SeriesDetail series={data} />;
}
```

---

## 7. إضافة Endpoint جديد

1. أضف Zod schema في `src/api/schemas.ts`
2. أضف DTO interface في `src/api/types.ts` (إن احتجت)
3. أضف method في الـ service المناسب داخل `src/api/services/`
4. استخدمه في شاشة عبر `useQuery` أو `useMutation`
