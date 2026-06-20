import { isUrlSafe } from "./certificatePinning";
import { sanitizeUrl } from "./sanitize";

export interface SecureRequestConfig {
  url: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

export interface SecureRequestResult<T = unknown> {
  data: T;
  status: number;
  headers: Record<string, string>;
  duration: number;
}

export class SecureNetworkError extends Error {
  constructor(
    message: string,
    public readonly code: "BLOCKED_DOMAIN" | "TIMEOUT" | "NETWORK_ERROR" | "INVALID_URL",
  ) {
    super(message);
    this.name = "SecureNetworkError";
  }
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "1; mode=block",
  "Cache-Control": "no-store",
  "Pragma": "no-cache",
};

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_SIZE_BYTES = 10 * 1024 * 1024;

export async function secureRequest<T = unknown>(
  config: SecureRequestConfig,
): Promise<SecureRequestResult<T>> {
  const sanitizedUrl = sanitizeUrl(config.url);
  if (!sanitizedUrl) {
    throw new SecureNetworkError("Invalid URL", "INVALID_URL");
  }

  if (!isUrlSafe(sanitizedUrl)) {
    throw new SecureNetworkError(`Blocked domain: ${sanitizedUrl}`, "BLOCKED_DOMAIN");
  }

  const controller = new AbortController();
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const startTime = Date.now();

  try {
    const response = await fetch(sanitizedUrl, {
      method: config.method,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "application/json",
        ...(config.headers ?? {}),
      },
      body: config.body,
      signal: controller.signal,
    });

    const contentLength = response.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > MAX_RESPONSE_SIZE_BYTES) {
      throw new SecureNetworkError("Response too large", "NETWORK_ERROR");
    }

    const data = response.status !== 204 ? (await response.json() as T) : (undefined as T);

    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    return {
      data,
      status: response.status,
      headers: responseHeaders,
      duration: Date.now() - startTime,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new SecureNetworkError("Request timed out", "TIMEOUT");
    }
    if (err instanceof SecureNetworkError) throw err;
    throw new SecureNetworkError("Network error", "NETWORK_ERROR");
  } finally {
    clearTimeout(timeoutId);
  }
}

export function buildSecureHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Client-Version": process.env["EXPO_PUBLIC_APP_VERSION"] ?? "1.0.0",
    "X-Platform": "mobile",
    "X-Request-ID": crypto.randomUUID?.() || `${Date.now()}-${crypto.getRandomValues(new Uint8Array(9)).toString()}`,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

export function sanitizeRequestBody(body: unknown): string {
  const serialized = JSON.stringify(body);
  if (serialized.length > 1_000_000) {
    throw new SecureNetworkError("Request body too large", "INVALID_URL");
  }
  return serialized;
}
