export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  code?: string;
  timestamp?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface ApiErrorPayload {
  message: string;
  code?: string;
  field?: string;
  details?: unknown;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface AuthTokens extends TokenPair {
  userId: string;
}

export interface RequestInterceptor {
  onRequest?: (config: RequestConfig) => Promise<RequestConfig> | RequestConfig;
  onRequestError?: (error: unknown) => Promise<never>;
}

export interface ResponseInterceptor<T = unknown> {
  onResponse?: (response: T) => Promise<T> | T;
  onResponseError?: (error: unknown) => Promise<never>;
}

export interface RequestConfig {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
  skipAuth?: boolean;
  skipRefresh?: boolean;
  retries?: number;
  timeout?: number;
  _retryCount?: number;
}

export interface NormalizedError {
  message: string;
  code: string;
  status: number;
  isNetworkError: boolean;
  isAuthError: boolean;
  isServerError: boolean;
  isClientError: boolean;
  isTimeout: boolean;
  originalError?: unknown;
}
