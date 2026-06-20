/**
 * HOXBOX - Shared TypeScript Types
 * Replaces 'any' with proper types
 */

// Network State
export interface NetworkState {
  isConnected: boolean | null;
  type: string | null;
  isInternetReachable: boolean | null;
  details: {
    isConnectionExpensive?: boolean;
    isFailOnWifi?: boolean;
    ssid?: string | null;
    bssid?: string | null;
    strength?: number | null;
    ipAddress?: string | null;
    subnet?: string | null;
    cellularGeneration?: string | null;
    carrier?: string | null;
  } | null;
}

// Pagination
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// Ad Events
export interface AdEvent {
  type: string;
  timestamp: number;
  data?: Record<string, unknown>;
}

export interface AdLoadOptions {
  width?: number;
  height?: number;
  testing?: boolean;
}

export interface AdReward {
  type: 'reward';
  amount: number;
  unit: string;
}

// Firebase Messaging
export interface FirebaseMessaging {
  getToken(): Promise<string>;
  onMessage(handler: (payload: FirebaseMessage) => void): () => void;
  onNotificationOpenedApp(handler: (payload: FirebaseMessage) => void): () => void;
}

export interface FirebaseMessage {
  notification?: {
    title?: string;
    body?: string;
    imageUrl?: string;
  };
  data?: Record<string, string>;
  from?: string;
  messageId?: string;
  sentTime?: number;
  ttl?: number;
}

// Push Notification
export interface NotificationPayload {
  id: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  timestamp: number;
  read?: boolean;
}

// Error types
export interface AppError extends Error {
  code?: string;
  status?: number;
  details?: Record<string, unknown>;
}

// Coin Transaction
export interface CoinTransaction {
  id: string;
  type: 'earn' | 'spend' | 'purchase' | 'bonus';
  amount: number;
  description: string;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

// User
export interface User {
  id: string;
  email: string;
  username?: string;
  createdAt: Date;
  updatedAt: Date;
}

// API Response
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
