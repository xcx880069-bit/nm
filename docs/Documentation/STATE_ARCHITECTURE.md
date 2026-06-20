# HOXBOX State Architecture

## Overview

The state management architecture follows a **separation of concerns** approach:
- **Server state** → React Query (`@tanstack/react-query`)
- **Client/UI state** → Zustand stores
- **Auth state** → React Context (AuthContext)

---

## State Layers

```
┌─────────────────────────────────────────────────────┐
│                   HOXBOX State                       │
├───────────────┬────────────────┬────────────────────┤
│  Auth Context │  Zustand Store │   React Query      │
│  (user data)  │  (app/UI state)│  (server cache)    │
└───────────────┴────────────────┴────────────────────┘
```

---

## 1. React Query — Server State

### Configuration (`src/lib/queryClient.ts`)

```ts
QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 min,      // data fresh for 5 min
      gcTime: 30 min,        // garbage collect after 30 min inactivity
      retryDelay: exponential backoff (max 30s),
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    }
  }
})
```

### Cache Persistence (`src/lib/queryPersister.ts`)
- Uses `@tanstack/query-async-storage-persister`
- Persists to AsyncStorage under key `@hoxbox_query_cache`
- Max age: 24 hours
- Cache buster: `"v1"` (bump to invalidate all caches on schema change)

### Query Keys (`QUERY_KEYS` in `queryClient.ts`)

```
series
├── list (with optional filters)
├── detail/:id
│   └── episodes
└── search/:query

user
├── profile
└── history
```

### Hooks (`src/hooks/useSeries.ts`)

| Hook | Description | Options |
|------|-------------|---------|
| `useSeriesList()` | All series | staleTime 10min, placeholderData |
| `useSeriesById(id)` | Single series | staleTime 10min, enabled guard |
| `useEpisodesForSeries(id)` | Episodes for series | staleTime 5min |
| `useSeriesSearch(query)` | Filtered search | staleTime 2min, always enabled |
| `usePrefetchSeriesDetail(id)` | Prefetch on hover | Triggers series + episodes prefetch |

---

## 2. Zustand — App Store

### `useAppStore` (`src/store/useAppStore.ts`)

**Middleware stack:** `subscribeWithSelector` → `persist`

**Persisted slices** (AsyncStorage key: `@hoxbox_app_store`):
- `playerPrefs` — user video preferences
- `playbackProgress` — per-episode position records
- `offlineQueue` — pending mutations to sync
- `lastSyncedAt` — timestamp of last successful sync

**Non-persisted slices:**
- `isOffline` — runtime network state
- `sessionCoinsEarned` — session-only counter
- `activeModal` — transient UI state

#### Player Preferences Schema

```ts
interface PlayerPreferences {
  defaultMuted: boolean;
  autoplay: boolean;
  qualityHint: "auto" | "low" | "high";
  subtitlesEnabled: boolean;
  playbackRate: number;
}
```

#### Playback Progress Schema

```ts
interface PlaybackRecord {
  episodeId: string;
  seriesId: string;
  positionMs: number;
  updatedAt: number;
}
```

#### Offline Queue Schema

```ts
interface OfflineQueueItem {
  id: string;
  type: "recordWatch" | "toggleLike" | "submitRating" | "updateUser";
  payload: Record<string, unknown>;
  createdAt: number;
  retries: number;   // max 3 before discard
}
```

#### Selectors (stable function references)

```ts
selectIsOffline        // (s) => s.isOffline
selectPlayerPrefs      // (s) => s.playerPrefs
selectOfflineQueue     // (s) => s.offlineQueue
selectPlaybackProgress // (episodeId) => (s) => s.playbackProgress[episodeId]
```

---

### `useSeriesStore` (`src/store/useSeriesStore.ts`)

Normalized series state for O(1) entity lookups:

```
series: {
  ids: string[],                    // ordered ID list
  entities: Record<string, Series>  // O(1) lookup
}

episodes: {
  bySeriesId: Record<string, string[]>,   // series → episode IDs
  entities: Record<string, Episode>        // O(1) lookup
}
```

**Why normalized?** Avoids duplicating series data across multiple list renders. Updates to a single series propagate everywhere without array scanning.

#### Saved Series
- `savedSeriesIds: string[]` — stored in memory (extend to persist if needed)
- `toggleSaved(id)` — idempotent toggle
- `isSaved(id)` — O(1) lookup via `includes`

#### Search History
- Max 10 items
- Deduplication on new entries
- Most recent first

---

## 3. Auth Context — User State

Kept in React Context for deep component access without prop drilling.

**Responsibilities:**
- User identity & JWT token management
- Watch history, likes, ratings (AsyncStorage-backed)
- Session timeout (30 min inactivity)
- Coin balance

**Optimizations applied:**
- All callbacks wrapped in `useCallback`
- Context value memoized with `useMemo`
- `isMountedRef` prevents state updates after unmount

---

## 4. Offline Queue Flow

```
User Action (offline)
       │
       ▼
enqueueOfflineAction() → Zustand offlineQueue
       │
       ▼
Persisted to AsyncStorage
       │
Network Restored
       │
       ▼
useOfflineQueue detects isOffline = false
       │
       ▼
processQueue() iterates items
       │
    ┌──┴──────────────────┐
    │ Success             │ Failure (retries < 3)
    │                     │
    ▼                     ▼
dequeueOfflineAction  incrementRetry()
                      (retry on next reconnect)
```

---

## 5. Data Flow Diagram

```
┌─────────────┐    useSeriesList()    ┌──────────────┐
│  HomeScreen │ ──────────────────── │ React Query  │
│             │ ◄────── data ─────── │   Cache      │
└─────────────┘                      └──────┬───────┘
                                            │ persists
                                     ┌──────▼───────┐
                                     │ AsyncStorage │
                                     │ (24hr cache) │
                                     └──────────────┘

┌─────────────┐  selectPlaybackProgress  ┌──────────────┐
│ VideoPlayer │ ─────────────────────── │  Zustand     │
│             │ ◄──── positionMs ─────  │  AppStore    │
└─────────────┘                         └──────┬───────┘
                                               │ persists
                                        ┌──────▼───────┐
                                        │ AsyncStorage │
                                        └──────────────┘
```

---

## 6. Cache Invalidation Strategy

| Event | Action |
|-------|--------|
| User signs out | Invalidate `user.*` queries |
| Episode unlocked | Invalidate `series.episodes(seriesId)` |
| Rating submitted | Optimistic update → invalidate `series.detail(id)` |
| Network reconnect | React Query auto-refetches stale queries |
| App upgrade | Bump cache buster `"v1"` → `"v2"` to purge old cache |
| 24hr expiry | `PersistQueryClientProvider.maxAge` auto-purges |

---

## 7. File Map

```
src/
├── store/
│   ├── useAppStore.ts      — App/player/offline state (persisted)
│   ├── useSeriesStore.ts   — Normalized series entities
│   └── index.ts            — Re-exports + selectors
├── lib/
│   ├── queryClient.ts      — QueryClient + QUERY_KEYS
│   ├── queryPersister.ts   — AsyncStorage persister
│   └── index.ts
├── hooks/
│   ├── useSeries.ts        — React Query hooks for series
│   ├── useOffline.ts       — Network detection
│   ├── useOfflineQueue.ts  — Offline mutation queue processor
│   └── index.ts
└── features/
    └── auth/
        └── AuthContext.tsx — User auth state
```
