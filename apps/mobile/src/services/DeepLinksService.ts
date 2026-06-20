/**
 * Deep Links Service for HOXBOX
 * Supports universal links and custom URL schemes
 */

import * as Linking from 'expo-linking';

// URL Scheme: hoxbox://
export const URL_SCHEME = 'hoxbox';

// Deep link paths
export const DEEP_LINKS = {
  SERIES: 'series/:id',
  EPISODE: 'episode/:id',
  AUTH: 'auth',
  LOGIN: 'sign-in',
  REGISTER: 'sign-up',
  VERIFY_OTP: 'verify-otp',
  WATCH: 'watch/:episodeId',
  SEARCH: 'search',
  PROFILE: 'profile',
  SETTINGS: 'settings',
  COINS: 'coins',
  PROMO: 'promo/:code',
};

// Generate deep link URL
export function generateDeepLink(path: string, params?: Record<string, string>): string {
  let url = `${URL_SCHEME}://${path}`;
  
  if (params) {
    const queryString = Object.entries(params)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
    url += `?${queryString}`;
  }
  
  return url;
}

// Parse incoming deep link
export function parseDeepLink(url: string): {
  path: string;
  params: Record<string, string>;
} | null {
  try {
    const parsed = Linking.parse(url);
    return {
      path: parsed.path || '',
      params: parsed.queryParams || {},
    };
  } catch (error) {
    console.error('Failed to parse deep link:', error);
    return null;
  }
}

// Handle deep link navigation
export function handleDeepLink(url: string): string | null {
  const parsed = parseDeepLink(url);
  if (!parsed) return null;
  
  const { path, params } = parsed;
  
  if (path.startsWith('series/')) {
    const seriesId = path.split('/')[1];
    return `/series/${seriesId}`;
  }
  
  if (path.startsWith('episode/')) {
    const episodeId = path.split('/')[1];
    return `/video-player?episode=${episodeId}`;
  }
  
  if (path === 'auth' || path === 'sign-in') return '/sign-in';
  if (path === 'register' || path === 'sign-up') return '/sign-up';
  if (path === 'verify-otp') return '/verify-otp';
  if (path === 'profile') return '/(tabs)/profile';
  if (path === 'settings') return '/settings';
  if (path === 'coins') return '/coins';
  if (path === 'search') return '/(tabs)/discover';
  if (path.startsWith('watch/')) return '/video-player';
  
  return null;
}

// Universal Links domains
export const UNIVERSAL_LINKS = {
  domains: ['hoxbox.com', 'www.hoxbox.com'],
  paths: {
    series: '/series/*',
    episode: '/watch/*',
    promo: '/promo/*',
  },
};

// Generate shareable link
export function generateShareLink(type: 'series' | 'episode' | 'promo', id: string): string {
  const baseUrl = 'https://hoxbox.com';
  
  switch (type) {
    case 'series':
      return `${baseUrl}/series/${id}`;
    case 'episode':
      return `${baseUrl}/watch/${id}`;
    case 'promo':
      return `${baseUrl}/promo/${id}`;
    default:
      return baseUrl;
  }
}

// Referral tracking
export function generateReferralLink(referrerId: string): string {
  return `${generateShareLink('series', 'home')}?ref=${referrerId}`;
}
