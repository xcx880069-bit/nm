/**
 * Token Manager — HOXBOX
 * Stores JWT tokens securely (Keychain on native, localStorage on web)
 */
import { secureStorage } from "@lib/secureStorage";

const KEYS = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
  TOKEN_EXPIRES_AT: "token_expires_at",
  USER_ID: "token_user_id",
} as const;

const CLOCK_SKEW_BUFFER_MS = 30_000;

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  userId: string;
}

export const tokenManager = {
  async saveTokens(tokens: StoredTokens): Promise<void> {
    await Promise.all([
      secureStorage.setItem(KEYS.ACCESS_TOKEN, tokens.accessToken),
      secureStorage.setItem(KEYS.REFRESH_TOKEN, tokens.refreshToken),
      secureStorage.setItem(KEYS.TOKEN_EXPIRES_AT, String(tokens.expiresAt)),
      secureStorage.setItem(KEYS.USER_ID, tokens.userId),
    ]);
  },
  async getAccessToken(): Promise<string | null> {
    return secureStorage.getItem(KEYS.ACCESS_TOKEN);
  },
  async getRefreshToken(): Promise<string | null> {
    return secureStorage.getItem(KEYS.REFRESH_TOKEN);
  },
  async getTokens(): Promise<StoredTokens | null> {
    const [accessToken, refreshToken, expiresAtStr, userId] = await Promise.all([
      secureStorage.getItem(KEYS.ACCESS_TOKEN),
      secureStorage.getItem(KEYS.REFRESH_TOKEN),
      secureStorage.getItem(KEYS.TOKEN_EXPIRES_AT),
      secureStorage.getItem(KEYS.USER_ID),
    ]);
    if (!accessToken || !refreshToken || !expiresAtStr || !userId) return null;
    const expiresAt = Number(expiresAtStr);
    if (Number.isNaN(expiresAt)) return null;
    return { accessToken, refreshToken, expiresAt, userId };
  },
  async updateAccessToken(accessToken: string, expiresAt: number): Promise<void> {
    await Promise.all([
      secureStorage.setItem(KEYS.ACCESS_TOKEN, accessToken),
      secureStorage.setItem(KEYS.TOKEN_EXPIRES_AT, String(expiresAt)),
    ]);
  },
  async clearTokens(): Promise<void> {
    await Promise.all([
      secureStorage.deleteItem(KEYS.ACCESS_TOKEN),
      secureStorage.deleteItem(KEYS.REFRESH_TOKEN),
      secureStorage.deleteItem(KEYS.TOKEN_EXPIRES_AT),
      secureStorage.deleteItem(KEYS.USER_ID),
    ]);
  },
  isAccessTokenExpired(expiresAt: number): boolean {
    return Date.now() + CLOCK_SKEW_BUFFER_MS >= expiresAt;
  },
  async hasValidTokens(): Promise<boolean> {
    const tokens = await this.getTokens();
    if (!tokens) return false;
    return !this.isAccessTokenExpired(tokens.expiresAt);
  },
};

export default tokenManager;
