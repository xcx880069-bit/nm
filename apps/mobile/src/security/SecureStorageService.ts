/**
 * HOXBOX - Secure Storage Service
 *
 * Uses expo-secure-store for all sensitive data storage.
 * expo-secure-store leverages the platform's Keychain (iOS) and
 * Android Keystore for hardware-backed encryption — no custom
 * XOR/AES layer needed on top.
 *
 * IMPORTANT: react-native-keychain was previously used but is NOT
 * in package.json.  We rely exclusively on expo-secure-store which
 * IS a declared dependency and provides equivalent security guarantees.
 */

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';

// SecureStore options — require device unlock for access
const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/**
 * Hash a value with SHA-256 (one-way) for cases where we need
 * to store a verification fingerprint rather than plaintext.
 * Uses expo-crypto which delegates to the platform's native CSPRNG.
 */
export const hashValue = async (value: string): Promise<string> => {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    value,
  );
  return digest;
};

/**
 * Secure Storage Class
 *
 * All items are stored through expo-secure-store which provides
 * hardware-backed encryption on both iOS (Keychain) and Android (Keystore).
 */
export class SecureStorageService {
  private static instance: SecureStorageService;

  private constructor() {}

  static getInstance(): SecureStorageService {
    if (!SecureStorageService.instance) {
      SecureStorageService.instance = new SecureStorageService();
    }
    return SecureStorageService.instance;
  }

  /**
   * Store encrypted data
   */
  async setSecureItem(key: string, value: unknown): Promise<void> {
    try {
      const jsonString = JSON.stringify(value);
      if (Platform.OS === 'web') {
        // Web fallback — NOT secure, only for development
        console.warn('[SecureStorage] Web platform — storing without hardware encryption');
        try { localStorage.setItem(`__hoxbox_secure_${key}`, jsonString); } catch { /* ignore */ }
        return;
      }
      await SecureStore.setItemAsync(
        `hoxbox_secure_${key}`,
        jsonString,
        SECURE_OPTIONS,
      );
    } catch (error) {
      console.error(`Failed to store secure item ${key}:`, error);
      throw error;
    }
  }

  /**
   * Retrieve and decrypt data
   */
  async getSecureItem<T>(key: string): Promise<T | null> {
    try {
      if (Platform.OS === 'web') {
        try {
          const raw = localStorage.getItem(`__hoxbox_secure_${key}`);
          return raw ? (JSON.parse(raw) as T) : null;
        } catch { return null; }
      }
      const jsonString = await SecureStore.getItemAsync(
        `hoxbox_secure_${key}`,
        SECURE_OPTIONS,
      );
      if (!jsonString) return null;
      return JSON.parse(jsonString) as T;
    } catch (error) {
      console.error(`Failed to retrieve secure item ${key}:`, error);
      return null;
    }
  }

  /**
   * Remove secure item
   */
  async removeSecureItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        try { localStorage.removeItem(`__hoxbox_secure_${key}`); } catch { /* ignore */ }
        return;
      }
      await SecureStore.deleteItemAsync(
        `hoxbox_secure_${key}`,
        SECURE_OPTIONS,
      );
    } catch (error) {
      console.error(`Failed to remove secure item ${key}:`, error);
    }
  }

  /**
   * Clear all known secure storage keys
   */
  async clearAll(): Promise<void> {
    const allKeys = Object.values(SECURE_STORAGE_KEYS);
    await Promise.allSettled(
      allKeys.map((key) => this.removeSecureItem(key)),
    );
  }
}

// Export singleton
export const secureStorage = SecureStorageService.getInstance();

/**
 * Secure storage keys
 */
export const SECURE_STORAGE_KEYS = {
  USER_TOKEN: 'user_token',
  REFRESH_TOKEN: 'refresh_token',
  ENCRYPTION_KEY: 'encryption_key',
  USER_DATA: 'user_data',
  SETTINGS: 'settings',
} as const;
