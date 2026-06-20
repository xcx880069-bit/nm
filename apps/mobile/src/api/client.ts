/**
 * HOXBOX API Client - PRODUCTION READY
 */

import { secureRequest, SecureNetworkError } from '@security/secureNetworking';
import { unwrapApiData } from './mappers';
import { ApiError } from './errorMapper';
export { ApiError } from './errorMapper';
import Constants from 'expo-constants';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  Constants.expoConfig?.extra?.apiUrl ||
  '';

/**
 * Validate the API URL configuration.
 * - Must not be empty
 * - Must be HTTPS in production (__DEV__ === false)
 */
function validateApiUrl(url: string): void {
  if (!url) {
    throw new Error(
      '[API] EXPO_PUBLIC_API_URL is not configured. ' +
      'Set the EXPO_PUBLIC_API_URL environment variable before starting the app.'
    );
  }

  try {
    const parsed = new URL(url);
    if (!__DEV__ && parsed.protocol !== 'https:') {
      throw new Error(
        `[API] API URL must use HTTPS in production. Got: ${parsed.protocol}//${parsed.host}`
      );
    }
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(`[API] Invalid API URL: "${url}"`);
    }
    throw err;
  }
}

validateApiUrl(API_BASE_URL);

export { getAccessToken } from '@features/auth/AuthContext';

let _getToken: (() => Promise<string | null>) | null = null;
let _onAuthFailure: (() => void) | null = null;

async function request<T>(endpoint: string, options: RequestInit & { skipAuth?: boolean; skipRefresh?: boolean } = {}): Promise<T> {
  let token: string | null = null;
  if (!options.skipAuth) {
    if (_getToken) {
      token = await _getToken();
    } else {
      try {
        const mod = require('@features/auth/AuthContext');
        token = await mod.getAccessToken?.();
      } catch {
        // Auth context not ready
      }
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const method = (options.method || 'GET').toUpperCase() as
    | 'GET'
    | 'POST'
    | 'PUT'
    | 'PATCH'
    | 'DELETE';

  const url = `${API_BASE_URL.replace(/\/$/, '')}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const response = await secureRequest<unknown>({
      url,
      method,
      headers,
      body: typeof options.body === 'string' ? options.body : undefined,
    });

    if (response.status >= 400) {
      if (response.status === 401 && !options.skipRefresh && !options.skipAuth) {
        // Token expired — trigger auth failure callback
        if (_onAuthFailure) _onAuthFailure();
      }
      const errorBody = response.data as { message?: string };
      throw new ApiError(errorBody?.message || 'Request failed', response.status, 'API_ERROR', response.data);
    }

    return unwrapApiData<T>(response.data);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof SecureNetworkError) {
      throw new ApiError(error.message, 0, 'NETWORK_ERROR');
    }
    throw error;
  }
}

export const apiClient = {
  configure: (config: {
    getAccessToken?: () => Promise<string | null>;
    refreshTokens?: () => Promise<string | null>;
    onAuthFailure?: () => void;
  }) => {
    if (config.getAccessToken) _getToken = config.getAccessToken;
    if (config.onAuthFailure) _onAuthFailure = config.onAuthFailure;
  },
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown, options?: { skipAuth?: boolean; skipRefresh?: boolean }) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined, ...options }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
};

export const api = {
  auth: {
    signIn: (email: string, password: string) =>
      request<any>('/auth/sign-in', { method: 'POST', body: JSON.stringify({ email, password }) }),
    signUp: (email: string, password: string, name: string) =>
      request<any>('/auth/sign-up', { method: 'POST', body: JSON.stringify({ email, password, name }) }),
    forgotPassword: (email: string) =>
      request<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    verifyOtp: (email: string, otp: string) =>
      request<any>('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
    resetPassword: (token: string, newPassword: string) =>
      request<any>('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) }),
    signOut: (refreshToken: string) =>
      request<any>('/auth/sign-out', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
    refreshToken: (refreshToken: string) =>
      request<any>('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
  },
  episodes: {
    getById: (id: string) => request<any>(`/episodes/${id}`),
    getAccess: (id: string) => request<any>(`/episodes/${id}/access`),
    getVideoUrl: (id: string) => request<any>(`/episodes/${id}/video`),
    unlockWithCoins: (id: string) => request<any>(`/episodes/${id}/unlock/coins`, { method: 'POST' }),
    unlockWithAd: (id: string, adWatchId: string) =>
      request<any>(`/episodes/${id}/unlock/ad`, {
        method: 'POST',
        body: JSON.stringify({ adWatchId }),
      }),
    getUnlocked: () => request<any>('/episodes/unlocked'),
    recordWatch: (id: string, positionMs: number) =>
      request<any>(`/episodes/${id}/watch`, {
        method: 'POST',
        body: JSON.stringify({ positionMs }),
      }),
    toggleLike: (id: string) => request<any>(`/episodes/${id}/like`, { method: 'POST' }),
    checkLike: (id: string) => request<any>(`/episodes/${id}/like`),
    getLatest: (params?: { limit?: number }) => {
      const qs = params?.limit ? `?limit=${params.limit}` : '';
      return request<any>(`/episodes/latest${qs}`);
    },
  },
  series: {
    getAll: (params?: { page?: number; limit?: number; genre?: string; search?: string; sort?: string }) => {
      const query = new URLSearchParams();
      if (params?.page) query.set('page', params.page.toString());
      if (params?.limit) query.set('limit', params.limit.toString());
      if (params?.genre) query.set('genre', params.genre);
      if (params?.search) query.set('search', params.search);
      if (params?.sort) query.set('sort', params.sort);
      const qs = query.toString();
      return request<any>(`/series${qs ? `?${qs}` : ''}`);
    },
    getById: (id: string) => request<any>(`/series/${id}`),
    getEpisodes: (id: string) => request<any>(`/series/${id}/episodes`),
    getByGenre: (genre: string, page = 1, limit = 30) =>
      request<any>(`/series/genre/${encodeURIComponent(genre)}?page=${page}&limit=${limit}`),
    getGenres: () => request<string[]>('/series/genres'),
  },
  banners: {
    getActive: () => request<any>('/banners/active'),
    recordClick: (id: string) => request<any>(`/banners/${id}/click`, { method: 'POST' }),
    recordView: (id: string) => request<any>(`/banners/${id}/view`, { method: 'POST' }),
  },
  categories: {
    getAll: () => request<any>('/categories'),
    getById: (id: string) => request<any>(`/categories/${id}`),
    getSeries: (id: string, page = 1, limit = 30) =>
      request<any>(`/categories/${id}/series?page=${page}&limit=${limit}`),
  },
  trending: {
    get: (limit = 8) => request<any>(`/trending?limit=${limit}`),
    getByCategory: (categoryId: string, limit = 3) =>
      request<any>(`/trending/category/${categoryId}?limit=${limit}`),
  },
  coins: {
    getBalance: () => request<any>('/coins/balance'),
    claimDailyBonus: () => request<any>('/coins/daily-bonus', { method: 'POST' }),
    getTransactions: (page = 1, limit = 20) =>
      request<any>(`/coins/transactions?page=${page}&limit=${limit}`),
  },
  ads: {
    canWatch: () => request<any>('/ads/status'),
    startWatch: (adType: string, adProvider: string, adId: string) =>
      request<any>('/ads/start', {
        method: 'POST',
        body: JSON.stringify({ adType, adProvider, adId }),
      }),
    completeWatch: (adWatchId: string, watchDurationMs: number) =>
      request<any>('/ads/complete', {
        method: 'POST',
        body: JSON.stringify({ adWatchId, watchDurationMs }),
      }),
    skipWatch: (adWatchId: string) =>
      request<any>('/ads/skip', { method: 'POST', body: JSON.stringify({ adWatchId }) }),
    getHistory: (page = 1, limit = 20) => request<any>(`/ads/history?page=${page}&limit=${limit}`),
  },
  notifications: {
    getAll: (page = 1, limit = 20) => request<any>(`/notifications/user?page=${page}&limit=${limit}`),
    markAsRead: (id: string) => request<any>(`/notifications/${id}/read`, { method: 'POST' }),
    markAllAsRead: () => request<any>('/notifications/read-all', { method: 'POST' }),
    getUnreadCount: () => request<any>('/notifications/unread-count'),
    registerFcmToken: (fcmToken: string) =>
      request<any>('/notifications/fcm-token', {
        method: 'POST',
        body: JSON.stringify({ fcmToken }),
      }),
  },
  user: {
    getProfile: () => request<any>('/users/me'),
    updateProfile: (data: { name?: string; avatarUrl?: string }) =>
      request<any>('/users/me', { method: 'PUT', body: JSON.stringify(data) }),
    deleteAccount: () => request<any>('/users/me', { method: 'DELETE' }),
    getWatchHistory: (page = 1, limit = 20) =>
      request<any>(`/users/me/history?page=${page}&limit=${limit}`),
    getLikes: (page = 1, limit = 20) => request<any>(`/users/me/likes?page=${page}&limit=${limit}`),
    getStats: () => request<any>('/users/me/stats'),
  },
  search: {
    search: (query: string, type?: 'series' | 'episodes' | 'all') =>
      request<any>(`/search?q=${encodeURIComponent(query)}${type ? `&type=${type}` : ''}`),
    autocomplete: (query: string) =>
      request<any>(`/search/autocomplete?q=${encodeURIComponent(query)}`),
  },
};
