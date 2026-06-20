/**
 * HOXBOX - App Store (Zustand + API Integration)
 * 
 * هذا الـ Store يربط حالة التطبيق بـ API الحقيقي
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MOCK_SERIES } from '@constants/mockData';
import { api, apiClient } from '@/api/client';
import { mapApiSeries, type ApiSeries } from '@/api/mappers';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  coinBalance: number;
  isPremium: boolean;
  createdAt: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'ar' | 'en';
  autoplay: boolean;
  quality: 'auto' | 'low' | 'medium' | 'high';
  notifications: {
    enabled: boolean;
    newEpisodes: boolean;
    recommendations: boolean;
    systemAlerts: boolean;
  };
}

interface AppState {
  // User
  user: User | null;
  isAuthenticated: boolean;
  
  // Coins
  coinBalance: number;
  
  // Series Cache
  featuredSeries: any[];
  recentSeries: any[];
  watchlist: string[];
  
  // Settings
  settings: AppSettings;
  
  // App State
  isLoading: boolean;
  isInitialized: boolean;
  hasSeenOnboarding: boolean;
  
  // Notifications
  unreadNotifications: number;
  
  // Actions - User
  setUser: (user: User | null) => void;
  updateUserBalance: (balance: number) => void;
  login: (user: User) => void;
  logout: () => void;
  
  // Actions - Coins
  fetchCoinBalance: () => Promise<void>;
  addCoins: (amount: number) => void;
  deductCoins: (amount: number) => void;
  
  // Actions - Series
  fetchFeaturedSeries: () => Promise<void>;
  fetchRecentSeries: () => Promise<void>;
  addToWatchlist: (seriesId: string) => void;
  removeFromWatchlist: (seriesId: string) => void;
  isInWatchlist: (seriesId: string) => boolean;
  
  // Actions - Settings
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetSettings: () => void;
  
  // Actions - App
  initialize: () => Promise<void>;
  setHasSeenOnboarding: (value: boolean) => void;
  
  // Actions - Notifications
  fetchUnreadNotifications: () => Promise<void>;
  setUnreadCount: (count: number) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Default Values
// ─────────────────────────────────────────────────────────────────────────────

const defaultSettings: AppSettings = {
  theme: 'dark',
  language: 'ar',
  autoplay: true,
  quality: 'auto',
  notifications: {
    enabled: true,
    newEpisodes: true,
    recommendations: true,
    systemAlerts: true,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial State
      user: null,
      isAuthenticated: false,
      coinBalance: 0,
      featuredSeries: [],
      recentSeries: [],
      watchlist: [],
      settings: defaultSettings,
      isLoading: true,
      isInitialized: false,
      hasSeenOnboarding: false,
      unreadNotifications: 0,

      // ─────────────────────────────────────────────────────────────────────────
      // User Actions
      // ─────────────────────────────────────────────────────────────────────────

      setUser: (user) => set({ user }),

      updateUserBalance: (balance) => {
        const { user } = get();
        set({
          coinBalance: balance,
          user: user ? { ...user, coinBalance: balance } : null,
        });
      },

      login: (user) => set({
        user,
        isAuthenticated: true,
        coinBalance: user.coinBalance,
      }),

      logout: () => set({
        user: null,
        isAuthenticated: false,
        coinBalance: 0,
        featuredSeries: [],
        recentSeries: [],
        watchlist: [],
        unreadNotifications: 0,
      }),

      // ─────────────────────────────────────────────────────────────────────────
      // Coins Actions
      // ─────────────────────────────────────────────────────────────────────────

      fetchCoinBalance: async () => {
        try {
          const response = await apiClient.get<{ coins: number }>('/users/me');
          set({ coinBalance: response.coins });
        } catch (error) {
          console.error('Failed to fetch coin balance:', error);
        }
      },

      addCoins: (amount) => {
        const { coinBalance } = get();
        const newBalance = coinBalance + amount;
        set({ coinBalance: newBalance });
        
        const { user } = get();
        if (user) {
          set({ user: { ...user, coinBalance: newBalance } });
        }
      },

      deductCoins: (amount) => {
        const { coinBalance } = get();
        const newBalance = Math.max(0, coinBalance - amount);
        set({ coinBalance: newBalance });
        
        const { user } = get();
        if (user) {
          set({ user: { ...user, coinBalance: newBalance } });
        }
      },

      // ─────────────────────────────────────────────────────────────────────────
      // Series Actions
      // ─────────────────────────────────────────────────────────────────────────

      fetchFeaturedSeries: async () => {
        try {
          const trending = await api.trending.get(10);
          const list = Array.isArray(trending) ? trending : trending?.series || [];
          set({ featuredSeries: list.map((item: ApiSeries) => mapApiSeries(item)) });
        } catch {
          if (__DEV__) set({ featuredSeries: MOCK_SERIES.slice(0, 10) });
        }
      },

      fetchRecentSeries: async () => {
        try {
          const response = await api.series.getAll({ page: 1, limit: 10, sort: 'newest' });
          set({ recentSeries: (response.series || []).map((item: ApiSeries) => mapApiSeries(item)) });
        } catch {
          if (__DEV__) set({ recentSeries: MOCK_SERIES.slice(0, 10) });
        }
      },

      addToWatchlist: (seriesId) => {
        const { watchlist } = get();
        if (!watchlist.includes(seriesId)) {
          set({ watchlist: [...watchlist, seriesId] });
        }
      },

      removeFromWatchlist: (seriesId) => {
        const { watchlist } = get();
        set({ watchlist: watchlist.filter(id => id !== seriesId) });
      },

      isInWatchlist: (seriesId) => {
        return get().watchlist.includes(seriesId);
      },

      // ─────────────────────────────────────────────────────────────────────────
      // Settings Actions
      // ─────────────────────────────────────────────────────────────────────────

      updateSettings: (newSettings) => {
        const { settings } = get();
        set({ settings: { ...settings, ...newSettings } });
      },

      resetSettings: () => {
        set({ settings: defaultSettings });
      },

      // ─────────────────────────────────────────────────────────────────────────
      // App Actions
      // ─────────────────────────────────────────────────────────────────────────

      initialize: async () => {
        if (get().isInitialized) return;
        
        set({ isLoading: true });
        
        try {
          // جلب البيانات الأساسية بالتوازي
          await Promise.all([
            // جلب رصيد العملات إذا كان المستخدم مسجلاً
            get().isAuthenticated ? get().fetchCoinBalance() : Promise.resolve(),
            // جلب المسلسلات المميزة
            get().fetchFeaturedSeries(),
            // جلب عدد الإشعارات غير المقروءة
            get().isAuthenticated ? get().fetchUnreadNotifications() : Promise.resolve(),
          ]);
          
          set({ isInitialized: true, isLoading: false });
        } catch (error) {
          // Error logged
          set({ isLoading: false });
        }
      },

      setHasSeenOnboarding: (value) => set({ hasSeenOnboarding: value }),

      // ─────────────────────────────────────────────────────────────────────────
      // Notifications Actions
      // ─────────────────────────────────────────────────────────────────────────

      fetchUnreadNotifications: async () => {
        set({ unreadNotifications: 0 });
      },

      setUnreadCount: (count) => set({ unreadNotifications: count }),
    }),
    {
      name: 'hoxbox-app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        coinBalance: state.coinBalance,
        watchlist: state.watchlist,
        settings: state.settings,
        hasSeenOnboarding: state.hasSeenOnboarding,
      }),
    }
  )
);

// ─────────────────────────────────────────────────────────────────────────────
// Selectors
// ─────────────────────────────────────────────────────────────────────────────

export const useUser = () => useAppStore((state) => state.user);
export const useIsAuthenticated = () => useAppStore((state) => state.isAuthenticated);
export const useCoinBalance = () => useAppStore((state) => state.coinBalance);
export const useSettings = () => useAppStore((state) => state.settings);
export const useIsLoading = () => useAppStore((state) => state.isLoading);
export const useUnreadNotifications = () => useAppStore((state) => state.unreadNotifications);
export const useWatchlist = () => useAppStore((state) => state.watchlist);

// ─────────────────────────────────────────────────────────────────────────────
// Thunks (Async Actions)
// ─────────────────────────────────────────────────────────────────────────────

export const initializeApp = () => useAppStore.getState().initialize();
export const loginUser = (user: User) => useAppStore.getState().login(user);
export const logoutUser = () => useAppStore.getState().logout();
export const refreshCoins = () => useAppStore.getState().fetchCoinBalance();
export const refreshNotifications = () => useAppStore.getState().fetchUnreadNotifications();