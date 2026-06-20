/**
 * HOXBOX - Performance Optimization Configuration
 * @updated 2026-06-17
 */

export const PERFORMANCE_CONFIG = {
  // Image Optimization
  images: {
    progressive: true,
    maxWidth: 1920,
    maxHeight: 1080,
    quality: 85,
    useWebP: true,
    cacheMaxAge: 1000 * 60 * 60 * 24 * 7,
  },

  // Lazy Loading
  lazyLoading: {
    preloadRoutes: ['(tabs)/index', '(tabs)/discover'],
    lazyComponents: ['VideoPlayer', 'SearchModal', 'CoinPurchaseModal'],
    visibilityThreshold: 0.1,
  },

  // Hermes
  hermes: { enabled: true, jit: __DEV__ },

  // FlashList
  lists: {
    estimatedItemSize: 120,
    extraData: ['viewCount', 'isLiked'],
    refreshing: true,
    pullToRefresh: true,
  },

  // Cache
  cache: {
    api: { staleTime: 1000 * 60 * 5, cacheTime: 1000 * 60 * 60 * 24 },
    images: { maxSize: 100 * 1024 * 1024, maxAge: 1000 * 60 * 60 * 24 * 7 },
  },

  // Animations
  animations: {
    useNativeDriver: true,
    respectReducedMotion: true,
    fps: 60,
  },

  // Network
  network: { timeout: 30000, retries: 3, gzip: true },

  // Memory
  memory: {
    clearCacheOnMemoryWarning: true,
    maxImageCacheSize: 100,
    sessionDataRetention: 7,
  },
};

export default PERFORMANCE_CONFIG;
