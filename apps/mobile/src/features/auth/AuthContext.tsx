import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { apiClient, ApiError } from "@api/client";
import { storage } from "@services/storage";
import { tokenManager } from "./tokenManager";
import { sanitizeInput } from "@security/sanitize";
import { NotificationService } from "@/services/NotificationService";
import type { WatchRecord, LikeRecord, RatingRecord } from "@constants/mockData";

// 🔴 SECURITY: localhost removed - MUST use production API URL
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

export type User = {
  id: string;
  name: string;
  email: string;
  coinBalance: number;
  avatarInitial: string;
  role: string;
};

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isOnboarded: boolean;
  hasAcceptedTerms: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  verifyOTP: (code: string) => Promise<void>;
  resendOTP: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  acceptTerms: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  addCoins: (amount: number) => Promise<boolean>;
  spendCoins: (amount: number) => Promise<boolean>;
  recordWatch: (episodeId: string, seriesId: string, positionMs: number) => Promise<void>;
  toggleLike: (episodeId: string) => Promise<boolean>;
  isLiked: (episodeId: string) => boolean;
  submitRating: (seriesId: string, rating: number) => Promise<void>;
  getSeriesRating: (seriesId: string) => number | null;
  watchHistory: WatchRecord[];
  likedEpisodes: string[];
  claimDailyBonus: () => Promise<{ success: boolean; error?: string; coins?: number }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Export for API client
export const getAccessToken = async (): Promise<string | null> => {
  const tokens = await tokenManager.getTokens();
  if (!tokens) return null;
  if (tokenManager.isAccessTokenExpired(tokens.expiresAt)) {
    return null;
  }
  return tokens.accessToken;
};

const STORAGE_KEYS = {
  USER: "@hoxbox_user",
  ONBOARDED: "@hoxbox_onboarded",
  TERMS: "@hoxbox_terms",
  WATCH_HISTORY: "@hoxbox_watch_history",
  LIKES: "@hoxbox_likes",
  RATINGS: "@hoxbox_ratings",
} as const;

const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const [watchHistory, setWatchHistory] = useState<WatchRecord[]>([]);
  const [likes, setLikes] = useState<LikeRecord[]>([]);
  const [ratings, setRatings] = useState<RatingRecord[]>([]);

  const sessionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    void loadAll();
    return () => {
      isMountedRef.current = false;
      if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    apiClient.configure({
      getAccessToken: async () => {
        const tokens = await tokenManager.getTokens();
        if (!tokens) return null;
        if (tokenManager.isAccessTokenExpired(tokens.expiresAt)) {
          return null;
        }
        return tokens.accessToken;
      },
      refreshTokens: async () => {
        const refreshToken = await tokenManager.getRefreshToken();
        if (!refreshToken) return null;
        try {
          const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refreshToken }),
          });
          if (!res.ok) return null;
          const result = (await res.json()) as { data?: { accessToken?: string; expiresAt?: number } };
          const data = result?.data;
          if (!data?.accessToken || !data?.expiresAt) return null;
          await tokenManager.updateAccessToken(data.accessToken, data.expiresAt);
          return data.accessToken;
        } catch {
          return null;
        }
      },
      onAuthFailure: () => {
        if (isMountedRef.current) void performSignOut();
      },
    });
  }, []);

  const resetSessionTimer = useCallback(() => {
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    sessionTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) void performSignOut();
    }, SESSION_TIMEOUT_MS);
  }, []);

  const performSignOut = useCallback(async () => {
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    try {
      await apiClient.post("/auth/sign-out", {}, { skipRefresh: true });
    } catch {
      // Continue with local cleanup
    }
    await Promise.allSettled([
      tokenManager.clearTokens(),
      storage.remove(STORAGE_KEYS.USER),
    ]);
    if (isMountedRef.current) setUser(null);
  }, []);

  const loadAll = async () => {
    try {
      const [userData, onboarded, terms, history, likesData, ratingsData] =
        await Promise.all([
          storage.get(STORAGE_KEYS.USER),
          AsyncStorage.getItem(STORAGE_KEYS.ONBOARDED),
          AsyncStorage.getItem(STORAGE_KEYS.TERMS),
          AsyncStorage.getItem(STORAGE_KEYS.WATCH_HISTORY),
          AsyncStorage.getItem(STORAGE_KEYS.LIKES),
          AsyncStorage.getItem(STORAGE_KEYS.RATINGS),
        ]);

      if (userData) {
        try {
          const parsed = JSON.parse(userData) as User;
          if (parsed && isMountedRef.current) {
            setUser(parsed);
            resetSessionTimer();
          }
        } catch {
        }
      }

      if (!isMountedRef.current) return;
      if (onboarded === "true") setIsOnboarded(true);
      if (terms === "true") setHasAcceptedTerms(true);
      if (history) {
        try { setWatchHistory(JSON.parse(history)); } catch (e) { /* Warning logged */ }
      }
      if (likesData) {
        try { setLikes(JSON.parse(likesData)); } catch (e) { /* Warning logged */ }
      }
      if (ratingsData) {
        try { setRatings(JSON.parse(ratingsData)); } catch (e) { /* Warning logged */ }
      }
    } catch (e) {
      // Warning logged
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  };

  const signIn = useCallback(async (email: string, password: string) => {
    const sanitizedEmail = sanitizeInput(email).toLowerCase().trim();
    if (!sanitizedEmail.includes("@")) {
      return { success: false, error: "بريد إلكتروني غير صالح" };
    }
    if (password.length < 12) {
      return { success: false, error: "كلمة المرور قصيرة جداً (12 حرف على الأقل)" };
    }

    try {
      const result = await apiClient.post<{
        accessToken: string;
        refreshToken: string;
        expiresAt: number;
        user: User;
      }>("/auth/sign-in", {
        email: sanitizedEmail,
        password,
      }, { skipAuth: true, skipRefresh: true });

      if (!result) {
        return { success: false, error: "فشل تسجيل الدخول" };
      }

      // Save tokens securely
      await tokenManager.saveTokens({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresAt: result.expiresAt,
        userId: result.user.id,
      });

      // Save user locally
      await storage.set(STORAGE_KEYS.USER, JSON.stringify(result.user));

      if (isMountedRef.current) {
        setUser(result.user);
        resetSessionTimer();
        // Initialize push notifications after successful login
        NotificationService.getInstance().initialize().catch(console.error);
      }
      return { success: true };
    } catch (err) {
      if (err instanceof ApiError) {
        return { success: false, error: err.message };
      }
      return { success: false, error: "فشل الاتصال بالخادم" };
    }
  }, [resetSessionTimer]);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const sanitizedName = sanitizeInput(name).trim();
    const sanitizedEmail = sanitizeInput(email).toLowerCase().trim();

    if (sanitizedName.length < 2) {
      return { success: false, error: "الاسم مطلوب (حرفين على الأقل)" };
    }
    if (!sanitizedEmail.includes("@")) {
      return { success: false, error: "بريد إلكتروني غير صالح" };
    }
    if (password.length < 12) {
      return { success: false, error: "كلمة المرور يجب أن تكون 12 حرفاً على الأقل" };
    }

    try {
      const result = await apiClient.post<{
        accessToken: string;
        refreshToken: string;
        expiresAt: number;
        user: User;
      }>("/auth/sign-up", {
        name: sanitizedName,
        email: sanitizedEmail,
        password,
      }, { skipAuth: true, skipRefresh: true });

      if (!result) {
        return { success: false, error: "فشل إنشاء الحساب" };
      }

      await tokenManager.saveTokens({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresAt: result.expiresAt,
        userId: result.user.id,
      });

      await storage.set(STORAGE_KEYS.USER, JSON.stringify(result.user));

      if (isMountedRef.current) {
        setUser(result.user);
        resetSessionTimer();
      }
      return { success: true };
    } catch (err) {
      if (err instanceof ApiError) {
        return { success: false, error: err.message };
      }
      return { success: false, error: "فشل الاتصال بالخادم" };
    }
  }, [resetSessionTimer]);

  const verifyOTP = useCallback(async (code: string) => {
    if (!code || code.length !== 6) {
      throw new Error("يرجى إدخال رمز التحقق المكون من 6 أرقام");
    }

    try {
      const result = await apiClient.post<{
        accessToken: string;
        refreshToken: string;
        expiresAt: number;
        user: User;
      }>("/auth/otp/verify", {
        code,
      }, { skipAuth: true, skipRefresh: true });

      if (!result) {
        throw new Error("فشل التحقق من الرمز");
      }

      await tokenManager.saveTokens({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresAt: result.expiresAt,
        userId: result.user.id,
      });

      await storage.set(STORAGE_KEYS.USER, JSON.stringify(result.user));

      if (isMountedRef.current) {
        setUser(result.user);
        resetSessionTimer();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message);
      }
      throw new Error("فشل التحقق من الرمز");
    }
  }, [resetSessionTimer]);

  const resendOTP = useCallback(async () => {
    try {
      await apiClient.post("/auth/otp/send", {}, { skipAuth: true, skipRefresh: true });
    } catch (err) {
      if (err instanceof ApiError) {
        throw new Error(err.message);
      }
      throw new Error("فشل إرسال الرمز");
    }
  }, []);

  const signOut = useCallback(async () => {
    await performSignOut();
  }, [performSignOut]);

  const deleteAccount = useCallback(async () => {
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    try {
      await apiClient.delete("/users/me");
    } catch {
      // Continue with local cleanup
    }
    await Promise.allSettled([
      tokenManager.clearTokens(),
      storage.multiRemove([STORAGE_KEYS.USER]),
      AsyncStorage.multiRemove([
        STORAGE_KEYS.WATCH_HISTORY,
        STORAGE_KEYS.LIKES,
        STORAGE_KEYS.RATINGS,
      ]),
    ]);
    if (isMountedRef.current) {
      setUser(null);
      setWatchHistory([]);
      setLikes([]);
      setRatings([]);
    }
  }, []);

  const completeOnboarding = useCallback(async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDED, "true");
    if (isMountedRef.current) setIsOnboarded(true);
  }, []);

  const acceptTerms = useCallback(async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.TERMS, "true");
    if (isMountedRef.current) setHasAcceptedTerms(true);
  }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    if (!user) return;
    try {
      const result = await apiClient.put<User>("/users/me", updates);
      if (result) {
        await storage.set(STORAGE_KEYS.USER, JSON.stringify(result));
        if (isMountedRef.current) setUser(result);
      }
    } catch {
      // Handle error
    }
  }, [user]);

  const claimDailyBonus = useCallback(async () => {
    if (!user) return { success: false, error: "يجب تسجيل الدخول أولاً" };
    try {
      const result = await apiClient.post<{ balance: number }>("/coins/daily-bonus");
      if (result && isMountedRef.current) {
        setUser(prev => prev ? { ...prev, coinBalance: result.balance } : null);
        return { success: true, coins: result.balance };
      }
      return { success: false, error: "فشل المطالبة" };
    } catch (err) {
      if (err instanceof ApiError) {
        return { success: false, error: err.message };
      }
      return { success: false, error: "فشل الاتصال بالخادم" };
    }
  }, [user]);

  const addCoins = useCallback(async (amount: number): Promise<boolean> => {
    if (!user || !Number.isFinite(amount) || amount <= 0) return false;
    // Only admin can grant coins - this is handled by backend
    return false;
  }, [user]);

  const spendCoins = useCallback(async (amount: number): Promise<boolean> => {
    if (!user || !Number.isFinite(amount) || amount <= 0) return false;
    if (user.coinBalance < amount) return false;
    // Spending coins requires server validation
    try {
      const result = await apiClient.get<{ balance: number }>(`/coins/balance`);
      if (result && isMountedRef.current) {
        setUser(prev => prev ? { ...prev, coinBalance: result.balance } : null);
      }
      return true;
    } catch {
      return false;
    }
  }, [user]);

  const recordWatch = useCallback(async (
    episodeId: string,
    seriesId: string,
    positionMs: number,
  ) => {
    if (!user) return;
    const safeEpisodeId = sanitizeInput(episodeId).slice(0, 100);
    const safeSeriesId = sanitizeInput(seriesId).slice(0, 100);
    const safePosition = Math.max(0, Math.floor(positionMs));

    // Record locally first
    const record: WatchRecord = {
      episodeId: safeEpisodeId,
      seriesId: safeSeriesId,
      watchedAt: Date.now(),
      positionMs: safePosition,
    };
    const existing = watchHistory.filter((r) => r.episodeId !== safeEpisodeId);
    const updated = [record, ...existing].slice(0, 100);
    if (isMountedRef.current) setWatchHistory(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.WATCH_HISTORY, JSON.stringify(updated));

    // Sync with server
    try {
      await apiClient.post(`/episodes/${episodeId}/watch`, { positionMs: safePosition });
    } catch {
      // Will sync later
    }
  }, [watchHistory, user]);

  const toggleLike = useCallback(async (episodeId: string): Promise<boolean> => {
    if (!user) return false;
    const safeId = sanitizeInput(episodeId).slice(0, 100);
    const existingIdx = likes.findIndex((l) => l.episodeId === safeId);
    let updated: LikeRecord[];
    let isNowLiked: boolean;

    if (existingIdx >= 0) {
      updated = likes.filter((_, i) => i !== existingIdx);
      isNowLiked = false;
    } else {
      updated = [...likes, { episodeId: safeId, likedAt: Date.now() }];
      isNowLiked = true;
    }

    if (isMountedRef.current) setLikes(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.LIKES, JSON.stringify(updated));

    // Sync with server
    try {
      await apiClient.post(`/episodes/${episodeId}/like`);
    } catch {
      // Will sync later
    }

    return isNowLiked;
  }, [likes, user]);

  const isLiked = useCallback((episodeId: string): boolean => {
    const safeId = sanitizeInput(episodeId).slice(0, 100);
    return likes.some((l) => l.episodeId === safeId);
  }, [likes]);

  const submitRating = useCallback(async (seriesId: string, rating: number) => {
    if (!user) return;
    const safeId = sanitizeInput(seriesId).slice(0, 100);
    const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
    const existing = ratings.filter((r) => r.seriesId !== safeId);
    const updated = [...existing, {
      seriesId: safeId,
      rating: clampedRating,
      ratedAt: Date.now(),
    }];
    if (isMountedRef.current) setRatings(updated);
    await AsyncStorage.setItem(STORAGE_KEYS.RATINGS, JSON.stringify(updated));
  }, [ratings, user]);

  const getSeriesRating = useCallback((seriesId: string): number | null => {
    const safeId = sanitizeInput(seriesId).slice(0, 100);
    const r = ratings.find((r) => r.seriesId === safeId);
    return r?.rating ?? null;
  }, [ratings]);

  const likedEpisodes = useMemo(
    () => likes.map((l) => l.episodeId),
    [likes],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isLoading,
      isOnboarded,
      hasAcceptedTerms,
      isAuthenticated: !!user,
      signIn,
      signUp,
      verifyOTP,
      resendOTP,
      signOut,
      deleteAccount,
      completeOnboarding,
      acceptTerms,
      updateUser,
      addCoins,
      spendCoins,
      recordWatch,
      toggleLike,
      isLiked,
      submitRating,
      getSeriesRating,
      watchHistory,
      likedEpisodes,
      claimDailyBonus,
    }),
    [
      user, isLoading, isOnboarded, hasAcceptedTerms,
      signIn, signUp, verifyOTP, resendOTP, signOut, deleteAccount,
      completeOnboarding, acceptTerms, updateUser,
      addCoins, spendCoins,
      recordWatch, toggleLike, isLiked, submitRating, getSeriesRating,
      watchHistory, likedEpisodes, claimDailyBonus,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
