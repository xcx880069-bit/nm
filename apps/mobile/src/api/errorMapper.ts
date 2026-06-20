import type { NormalizedError } from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly data: unknown;
  readonly isApiError = true as const;

  constructor(
    message: string,
    status: number,
    code?: string,
    data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code ?? "UNKNOWN";
    this.data = data;
  }
}

export class NetworkError extends Error {
  readonly isNetworkError = true as const;
  constructor(message = "لا يوجد اتصال بالإنترنت") {
    super(message);
    this.name = "NetworkError";
  }
}

export class TimeoutError extends Error {
  readonly isTimeoutError = true as const;
  constructor(message = "انتهت مهلة الطلب") {
    super(message);
    this.name = "TimeoutError";
  }
}

export class AuthError extends ApiError {
  readonly isAuthError = true as const;
  constructor(message = "انتهت صلاحية الجلسة", code = "AUTH_EXPIRED") {
    super(message, 401, code);
    this.name = "AuthError";
  }
}

export function mapError(err: unknown): NormalizedError {
  if (err instanceof ApiError) {
    return {
      message: err.message,
      code: err.code,
      status: err.status,
      isNetworkError: false,
      isAuthError: err.status === 401 || err.status === 403,
      isServerError: err.status >= 500,
      isClientError: err.status >= 400 && err.status < 500,
      isTimeout: false,
      originalError: err,
    };
  }

  if (err instanceof TimeoutError) {
    return {
      message: err.message,
      code: "TIMEOUT",
      status: 0,
      isNetworkError: false,
      isAuthError: false,
      isServerError: false,
      isClientError: false,
      isTimeout: true,
      originalError: err,
    };
  }

  if (err instanceof NetworkError) {
    return {
      message: err.message,
      code: "NETWORK_ERROR",
      status: 0,
      isNetworkError: true,
      isAuthError: false,
      isServerError: false,
      isClientError: false,
      isTimeout: false,
      originalError: err,
    };
  }

  if (err instanceof Error && err.name === "AbortError") {
    return {
      message: "تم إلغاء الطلب",
      code: "ABORTED",
      status: 0,
      isNetworkError: false,
      isAuthError: false,
      isServerError: false,
      isClientError: false,
      isTimeout: false,
      originalError: err,
    };
  }

  return {
    message: "حدث خطأ غير متوقع",
    code: "UNKNOWN",
    status: 0,
    isNetworkError: true,
    isAuthError: false,
    isServerError: false,
    isClientError: false,
    isTimeout: false,
    originalError: err,
  };
}

export function isRetryable(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status >= 500 || err.status === 429;
  }
  if (err instanceof TimeoutError) return true;
  if (err instanceof NetworkError) return true;
  if (err instanceof Error && err.name === "AbortError") return false;
  return true;
}

export function getErrorMessage(err: unknown): string {
  return mapError(err).message;
}
