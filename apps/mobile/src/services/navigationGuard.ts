import { sanitizeId, sanitizeNavigationParam, sanitizeNumber } from "./sanitize";

export interface SeriesRouteParams {
  id: string;
}

export interface VideoPlayerRouteParams {
  episodeId: string;
  seriesId: string;
  startPosition?: number;
}

export interface VerifyOtpRouteParams {
  email: string;
}

export function guardSeriesParams(params: Record<string, unknown>): SeriesRouteParams | null {
  const id = sanitizeNavigationParam(params["id"]);
  if (!id) return null;
  return { id };
}

export function guardVideoPlayerParams(
  params: Record<string, unknown>,
): VideoPlayerRouteParams | null {
  const episodeId = sanitizeNavigationParam(params["episodeId"]);
  const seriesId = sanitizeNavigationParam(params["seriesId"]);
  if (!episodeId || !seriesId) return null;

  const startPosition = params["startPosition"] !== undefined
    ? sanitizeNumber(params["startPosition"], 0, 86_400_000)
    : undefined;

  return { episodeId, seriesId, startPosition };
}

export function guardVerifyOtpParams(
  params: Record<string, unknown>,
): VerifyOtpRouteParams | null {
  const raw = params["email"];
  if (typeof raw !== "string") return null;
  const email = raw
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .toLowerCase()
    .trim()
    .slice(0, 254);

  if (!email.includes("@")) return null;
  return { email };
}

export function assertNoSecretInParams(params: Record<string, unknown>): void {
  const sensitiveKeys = ["password", "token", "secret", "key", "auth", "credential"];
  for (const key of Object.keys(params)) {
    if (sensitiveKeys.some((k) => key.toLowerCase().includes(k))) {
      throw new Error(`منع: معامل حساس في الـ navigation params: ${key}`);
    }
  }
}

export function sanitizeAllParams(params: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const safeKey = sanitizeId(key);
    if (!safeKey) continue;
    if (typeof value === "string") {
      result[safeKey] = sanitizeNavigationParam(value);
    } else if (typeof value === "number") {
      result[safeKey] = String(sanitizeNumber(value));
    }
  }
  return result;
}
