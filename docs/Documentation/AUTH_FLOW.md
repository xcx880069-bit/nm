# AUTH FLOW — HOXBOX

**Date:** 2026-05-16  
**Architecture:** React Context + SecureStore + Token Pair

---

## نظرة عامة

يعتمد نظام المصادقة على React Context مع تخزين آمن للجلسة عبر `expo-secure-store`، مع دعم كامل لـ refresh token cycle وauto logout وsession restoration.

---

## 1. تدفق الإقلاع (App Launch)

```
App Launch (app/_layout.tsx)
    │
    ├─ AuthProvider يبدأ
    │       │
    │       ├─ loadAll() — تحميل متوازٍ:
    │       │       ├─ SecureStore.get(@hoxbox_user) → validate via UserSchema
    │       │       ├─ tokenManager.getTokens() → check expiry
    │       │       ├─ AsyncStorage.get(@hoxbox_onboarded)
    │       │       ├─ AsyncStorage.get(@hoxbox_terms)
    │       │       ├─ AsyncStorage.get(@hoxbox_watch_history)
    │       │       ├─ AsyncStorage.get(@hoxbox_likes)
    │       │       └─ AsyncStorage.get(@hoxbox_ratings)
    │       │
    │       └─ setIsLoading(false)
    │
    └─ app/index.tsx (Route Guard)
            │
            ├─ isLoading = true → null (splash نظام)
            │
            ├─ isAuthenticated && hasAcceptedTerms → /(tabs)
            │
            └─ else → /splash → /onboarding → /terms → /sign-in
```

---

## 2. تدفق تسجيل الدخول

```
المستخدم يدخل email + password
    │
    ├─ sanitizeEmail(email) + sanitizeInput(password)
    │
    ├─ SignInSchema.safeParse({ email, password })
    │       ├─ فشل → return { success: false, error: "..." }
    │       └─ نجاح → continue
    │
    ├─ [Production Mode]
    │       └─ authService.signIn(dto)
    │               ├─ POST /api/auth/sign-in
    │               ├─ SignInResponseSchema.safeParse(response)
    │               └─ tokenManager.saveTokens({ accessToken, refreshToken, expiresAt, userId })
    │
    ├─ [Current Mock Mode]
    │       └─ إنشاء User محلي → storage.set(@hoxbox_user, JSON)
    │
    ├─ setUser(newUser)
    ├─ resetSessionTimer() → 30 دقيقة
    └─ return { success: true }
```

---

## 3. تدفق Token Refresh

```
API Request يستقبل 401
    │
    ├─ skipRefresh = true؟ → رمي AuthError مباشرة
    │
    ├─ handleRefresh()
    │       │
    │       ├─ isRefreshing = true؟
    │       │       └─ إضافة Promise إلى refreshQueue (انتظار نتيجة واحدة)
    │       │
    │       ├─ tokenManager.getRefreshToken()
    │       │
    │       ├─ POST /api/auth/refresh { refreshToken }
    │       │
    │       ├─ نجاح → tokenManager.updateAccessToken(newToken, newExpiresAt)
    │       │          → إعلام refreshQueue بالـ token الجديد
    │       │          → إعادة المحاولة بـ Authorization header جديد
    │       │
    │       └─ فشل → refreshQueue يستقبل null
    │                → onAuthFailure() → performSignOut()
    │
    └─ isRefreshing = false
```

---

## 4. تدفق تسجيل الخروج الآمن

```
signOut() أو Session Timeout أو Auth Failure
    │
    ├─ clearTimeout(sessionTimer)
    │
    ├─ [متوازٍ]:
    │       ├─ tokenManager.clearTokens()
    │       │       ├─ SecureStore.delete(@hoxbox_access_token)
    │       │       ├─ SecureStore.delete(@hoxbox_refresh_token)
    │       │       ├─ SecureStore.delete(@hoxbox_token_expires_at)
    │       │       └─ SecureStore.delete(@hoxbox_token_user_id)
    │       │
    │       └─ storage.remove(@hoxbox_user)
    │
    ├─ setUser(null)
    │
    └─ app/index.tsx يعيد التوجيه → /splash
```

---

## 5. تدفق حذف الحساب

```
deleteAccount()
    │
    ├─ clearTimeout(sessionTimer)
    │
    ├─ [متوازٍ]:
    │       ├─ tokenManager.clearTokens()
    │       ├─ storage.multiRemove([@hoxbox_user])
    │       └─ AsyncStorage.multiRemove([
    │               @hoxbox_watch_history,
    │               @hoxbox_likes,
    │               @hoxbox_ratings
    │           ])
    │
    └─ setState: user=null, watchHistory=[], likes=[], ratings=[]
```

---

## 6. Route Guards

```
app/index.tsx
    ├─ isLoading → null (spinner)
    ├─ isAuthenticated && hasAcceptedTerms → /(tabs)
    └─ else → /splash

[أي شاشة محمية]
    └─ تستخدم useAuth() → if (!user) → router.replace('/sign-in')
```

---

## 7. Session Timer

```
signIn() ناجح
    └─ resetSessionTimer()
            └─ setTimeout(performSignOut, 30 * 60 * 1000)

[كل 30 دقيقة بدون نشاط]
    └─ performSignOut() تلقائياً
```

---

## 8. مخطط التخزين

| البيانات | المخزن | التشفير |
|---|---|---|
| User object | SecureStore | نعم (Keychain/Keystore) |
| Access Token | SecureStore | نعم |
| Refresh Token | SecureStore | نعم |
| Token ExpiresAt | SecureStore | نعم |
| Onboarded flag | AsyncStorage | لا (غير حساس) |
| Terms accepted | AsyncStorage | لا (غير حساس) |
| Watch History | AsyncStorage | لا (لا تشمل معلومات حساسة) |
| Likes | AsyncStorage | لا |
| Ratings | AsyncStorage | لا |

---

## 9. الانتقال للـ Backend الحقيقي

لتفعيل المصادقة الحقيقية مع backend:

1. فعّل `authService.signIn()` في `AuthContext.tsx` بدلاً من الـ mock
2. احذف بلوك إنشاء `newUser` المحلي
3. استخدم `tokenManager.saveTokens()` مع البيانات القادمة من API
4. فعّل `authService.refreshTokens()` في دالة `refreshTokens` في `configure()`
5. عيّن `EXPO_PUBLIC_DOMAIN` في `.env`
