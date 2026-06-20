const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
};

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F-\u009F]/g;
const NULL_BYTE_REGEX = /\0/g;
const HTML_TAG_REGEX = /<[^>]*>/g;
const SCRIPT_REGEX = /javascript:|data:|vbscript:|on\w+\s*=/gi;

export function sanitizeInput(input: string): string {
  if (typeof input !== "string") return "";
  return input
    .replace(NULL_BYTE_REGEX, "")
    .replace(CONTROL_CHAR_REGEX, "")
    .trim();
}

export function sanitizeHtml(input: string): string {
  if (typeof input !== "string") return "";
  return input
    .replace(NULL_BYTE_REGEX, "")
    .replace(HTML_TAG_REGEX, "")
    .replace(SCRIPT_REGEX, "")
    .replace(
      /[&<>"'/]/g,
      (char) => HTML_ENTITIES[char] ?? char,
    )
    .trim();
}

export function sanitizeUrl(url: string): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (SCRIPT_REGEX.test(trimmed)) return "";
  try {
    const parsed = new URL(trimmed);
    if (!["http:", "https:"].includes(parsed.protocol)) return "";
    return trimmed;
  } catch {
    return "";
  }
}

export function sanitizeSearchQuery(query: string): string {
  if (typeof query !== "string") return "";
  return query
    .replace(NULL_BYTE_REGEX, "")
    .replace(CONTROL_CHAR_REGEX, "")
    .replace(HTML_TAG_REGEX, "")
    .slice(0, 200)
    .trim();
}

export function sanitizeId(id: string): string {
  if (typeof id !== "string") return "";
  return id.replace(/[^a-zA-Z0-9\-_]/g, "").slice(0, 100);
}

export function sanitizeNavigationParam(param: unknown): string {
  if (typeof param !== "string") return "";
  return sanitizeId(param);
}

export function sanitizeNumber(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function sanitizeEmail(email: string): string {
  if (typeof email !== "string") return "";
  return email
    .replace(NULL_BYTE_REGEX, "")
    .replace(CONTROL_CHAR_REGEX, "")
    .toLowerCase()
    .trim()
    .slice(0, 254);
}
