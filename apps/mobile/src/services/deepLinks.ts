import * as Linking from "expo-linking";

const ALLOWED_SCHEMES = ["hoxbox://", "https://"];

const ALLOWED_HOSTS = [
  process.env["EXPO_PUBLIC_DOMAIN"] ?? "",
  "sonday.app",
  "www.sonday.app",
].filter(Boolean);

const ALLOWED_PATHS = [
  "/series/",
  "/(tabs)/",
  "/sign-in",
  "/sign-up",
  "/onboarding",
  "/verify-otp",
  "/forgot-password",
  "/privacy",
  "/terms",
  "/coins",
  "/shop",
];

export function isAllowedDeepLink(url: string): boolean {
  if (!url || typeof url !== "string") return false;

  const isAllowedScheme = ALLOWED_SCHEMES.some((s) => url.startsWith(s));
  if (!isAllowedScheme) return false;

  try {
    const parsed = new URL(url);

    if (parsed.protocol === "https:") {
      if (!ALLOWED_HOSTS.includes(parsed.hostname)) return false;
    }

    const pathMatches = ALLOWED_PATHS.some(
      (p) => parsed.pathname === p || parsed.pathname.startsWith(p),
    );
    if (!pathMatches) return false;

    const params = parsed.searchParams;
    for (const [, value] of params.entries()) {
      if (/javascript:|data:|vbscript:/i.test(value)) return false;
      if (/<[^>]*>/g.test(value)) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function sanitizeDeepLinkParams(url: string): Record<string, string> {
  if (!url || typeof url !== "string") return {};

  try {
    const parsed = new URL(url);
    const result: Record<string, string> = {};

    parsed.searchParams.forEach((value, key) => {
      const sanitizedKey = key.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 50);
      const sanitizedValue = value
        .replace(/[\u0000-\u001F]/g, "")
        .replace(/<[^>]*>/g, "")
        .slice(0, 500);

      if (sanitizedKey) {
        result[sanitizedKey] = sanitizedValue;
      }
    });

    return result;
  } catch {
    return {};
  }
}

export function handleDeepLink(
  url: string,
  onAllowed: (url: string, params: Record<string, string>) => void,
  onBlocked?: (url: string) => void,
): void {
  if (!isAllowedDeepLink(url)) {
    onBlocked?.(url);
    return;
  }

  const params = sanitizeDeepLinkParams(url);
  onAllowed(url, params);
}

export function useDeepLinkGuard(
  onAllowed: (url: string, params: Record<string, string>) => void,
) {
  const subscription = Linking.addEventListener("url", ({ url }) => {
    handleDeepLink(url, onAllowed);
  });

  return () => subscription.remove();
}
