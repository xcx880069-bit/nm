# HOXBOX — Architecture Document

## Overview

HOXBOX is a React Native / Expo mobile application for streaming short-form Arabic drama series. It is built with a **Clean Architecture** approach organised under `src/` while keeping Expo Router's required `app/` directory at the project root.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 54 / React Native 0.81 |
| Navigation | Expo Router 6 (file-based) |
| Language | TypeScript 5.9 (strict mode) |
| State — server | TanStack React Query |
| State — global UI | Zustand 5 |
| State — auth/user | React Context + `useMemo` |
| Storage | `expo-secure-store` (sensitive) + `AsyncStorage` (non-sensitive) |
| Validation | Zod v4 |
| Fonts | Cairo (Arabic) + Inter (Latin) via `@expo-google-fonts` |
| HTTP Client | Custom fetch-based `ApiClient` with retry + interceptors |

---

## Directory Structure

```
artifacts/hoxbox/
├── app/                        ← Expo Router entry (MUST stay at root)
│   ├── _layout.tsx             ← Root providers: Auth, Query, SafeArea, Gesture
│   ├── index.tsx               ← Route guard (redirect logic)
│   ├── (tabs)/                 ← Main tab navigation
│   │   ├── _layout.tsx         ← Tab bar (Native Glass / Classic fallback)
│   │   ├── index.tsx           ← Home screen (hero banners, categories)
│   │   ├── discover.tsx        ← Search & genre exploration
│   │   ├── library.tsx         ← Watch history & favourites
│   │   └── profile.tsx         ← Account settings
│   ├── series/[id].tsx         ← Series detail & episode list
│   ├── video-player.tsx        ← Portrait video player (ads, progress tracking)
│   ├── sign-in.tsx             ← Authentication
│   ├── sign-up.tsx             ← Registration
│   ├── onboarding.tsx          ← First-run introduction
│   ├── splash.tsx              ← Animated splash gate
│   ├── coins.tsx               ← Virtual currency management
│   ├── shop.tsx                ← Coin packages store
│   ├── edit-profile.tsx
│   ├── settings.tsx
│   ├── verify-otp.tsx
│   ├── forgot-password.tsx
│   ├── privacy.tsx
│   └── terms.tsx
│
├── src/                        ← All organised source code
│   ├── features/               ← Feature-scoped modules (vertical slices)
│   │   └── auth/
│   │       ├── AuthContext.tsx ← Auth provider + useAuth hook
│   │       ├── schemas.ts      ← Zod validation schemas
│   │       └── index.ts        ← Barrel export
│   │
│   ├── theme/                  ← Design system tokens
│   │   ├── colors.ts           ← Dark-first colour palette
│   │   ├── design.ts           ← Spacing, radius, typography, shadows, animation
│   │   └── index.ts
│   │
│   ├── types/                  ← Global TypeScript types / interfaces
│   │   ├── models.ts           ← Series, Episode, User, WatchRecord, etc.
│   │   └── index.ts
│   │
│   ├── constants/              ← App-wide constant data
│   │   ├── mockData.ts         ← 270 series, 60 ep/series, MEDIA URLs, CATEGORIES
│   │   └── index.ts
│   │
│   ├── components/             ← Shared / reusable UI components
│   │   ├── ErrorBoundary.tsx
│   │   ├── ErrorFallback.tsx
│   │   ├── KeyboardAwareScrollViewCompat.tsx
│   │   └── index.ts
│   │
│   ├── hooks/                  ← Shared React hooks
│   │   ├── useColors.ts        ← Theme-aware colour tokens
│   │   ├── useOffline.ts       ← Network connectivity detection
│   │   └── index.ts
│   │
│   ├── api/                    ← HTTP client layer
│   │   ├── client.ts           ← ApiClient class + singleton + ApiError
│   │   └── index.ts
│   │
│   ├── services/               ← Platform service wrappers
│   │   ├── storage.ts          ← SecureStore + AsyncStorage abstraction
│   │   └── index.ts
│   │
│   ├── store/                  ← Zustand global stores
│   │   ├── useAppStore.ts      ← Player prefs, offline state, modal, coin session
│   │   └── index.ts
│   │
│   ├── lib/                    ← Third-party library configuration
│   │   ├── queryClient.ts      ← TanStack QueryClient singleton
│   │   └── index.ts
│   │
│   └── utils/                  ← Pure utility functions
│       ├── format.ts           ← formatTime, formatViewCount, clamp, truncate
│       └── index.ts
│
├── assets/
│   └── images/                 ← series1–3.png, icon.png, splash.png
│
└── [Legacy stubs]              ← Old dirs kept as re-exports → src/*
    ├── context/AuthContext.tsx
    ├── hooks/useColors.ts
    ├── hooks/useOffline.ts
    ├── services/api.ts
    ├── services/storage.ts
    ├── stores/useAppStore.ts
    ├── components/ErrorBoundary.tsx
    ├── components/ErrorFallback.tsx
    ├── constants/colors.ts
    ├── constants/design.ts
    └── constants/mockData.ts
```

---

## Path Aliases (tsconfig.json)

| Alias | Resolves to |
|---|---|
| `@/*` | `./*` (root — backward compat) |
| `@features/*` | `./src/features/*` |
| `@theme/*` | `./src/theme/*` |
| `@components/*` | `./src/components/*` |
| `@services/*` | `./src/services/*` |
| `@api/*` | `./src/api/*` |
| `@hooks/*` | `./src/hooks/*` |
| `@store/*` | `./src/store/*` |
| `@app-types/*` | `./src/types/*` |
| `@constants/*` | `./src/constants/*` |
| `@utils/*` | `./src/utils/*` |
| `@lib/*` | `./src/lib/*` |

---

## Architecture Decisions

### 1. `app/` stays at root
Expo Router requires file-based routing from `app/`. Moving it inside `src/` is not supported without custom Metro config changes. The `src/` directory holds all business logic.

### 2. Re-export stubs for backward compatibility
The old `context/`, `hooks/`, `services/`, `stores/`, `components/`, `constants/` directories are kept as single-line re-export files pointing to `src/`. This means existing `app/` screen files continue to import via `@/context/AuthContext`, `@/hooks/useColors`, etc., without modification.

### 3. Auth via React Context (not Zustand)
Auth state (user, history, likes, ratings) is deliberately kept in React Context because it requires async initialisation at the tree root and involves complex interdependencies. Zustand is reserved for fast, synchronous UI state (`useAppStore`).

### 4. Dark-first palette, single theme
The app targets a cinematic dark aesthetic. `colors.light` is actually the dark palette (legacy naming). RTL is handled at the OS level through React Native's built-in `I18nManager`.

### 5. Mock data is a drop-in replacement for the API
`src/constants/mockData.ts` is structured to mirror the eventual API shape (same field names, same types). Switching to live data means replacing `getEpisodesForSeries(id)` with a React Query hook calling `apiClient.get('/series/:id/episodes')`.

### 6. QueryClient configured with sensible defaults
The `queryClient` singleton lives in `src/lib/queryClient.ts` with `staleTime: 5min` and `retry: 2`, extracted from `app/_layout.tsx` for testability.

---

## Auth Flow

```
App launch
  └─ loadAll() ─ restore from SecureStore / AsyncStorage
       ├─ isAuthenticated + hasAcceptedTerms → /(tabs)
       ├─ isAuthenticated (no terms) → /terms
       ├─ !isAuthenticated + isOnboarded → /sign-in
       └─ !isOnboarded → /splash → /onboarding → /terms
```

---

## Coin Economy

- **Earn**: complete episode (≥80% watch), daily bonus, ad viewing
- **Spend**: unlock premium episodes (≥episode 4, cost: 1000 coins/ep)
- **Storage**: coin balance stored inside the `User` object in SecureStore
- **Tracking**: session coins tracked separately in `useAppStore.sessionCoinsEarned`

---

## Design System

Tokens live in `src/theme/`:

- **Colors** (`colors.ts`): 30+ semantic tokens (primary, secondary, surface0–3, text, muted, etc.)
- **Spacing** (`design.ts`): 4-point grid scale (xs→4xl)
- **Radius** (`design.ts`): sm→full
- **Typography** (`design.ts`): Cairo font family, size scale, weight map
- **Shadows** (`design.ts`): sm/md/lg + `glow(color)` helper
- **Animation** (`design.ts`): spring presets + timing constants
- **Hit slop** (`design.ts`): sm/md/lg touch target helpers

---

## Extending the Architecture

### Adding a new feature
1. Create `src/features/<name>/` with a component, hook, and `index.ts` barrel
2. If it needs API calls, add a React Query hook inside the feature folder
3. If it needs global state, extend `src/store/useAppStore.ts`

### Adding a new screen
1. Create `app/<name>.tsx` (Expo Router file-based routing handles the rest)
2. Register it in `app/_layout.tsx` Stack

### Connecting to the real backend
1. `apiClient` in `src/api/client.ts` is already configured to hit `EXPO_PUBLIC_DOMAIN`
2. Set the env var and replace mock calls with `useQuery(() => apiClient.get(...))`
