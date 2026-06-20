import AsyncStorage from "@react-native-async-storage/async-storage";
import { secureStorage } from "@lib/secureStorage";

const SECURE_KEYS = new Set([
  "@hoxbox_user",
  "@hoxbox_access_token",
  "@hoxbox_refresh_token",
  "@hoxbox_token_expires_at",
  "@hoxbox_token_user_id",
  "@hoxbox_session_token",
]);


const MAX_SECURE_VALUE_LENGTH = 2048;
const MAX_ASYNC_VALUE_LENGTH = 1_048_576;

function validateKey(key: string): void {
  if (!key || typeof key !== "string") throw new Error("مفتاح التخزين غير صالح");
  if (key.length > 200) throw new Error("مفتاح التخزين طويل جداً");
}

function validateValue(value: string, isSecure: boolean): void {
  if (isSecure && value.length > MAX_SECURE_VALUE_LENGTH) {
    throw new Error("قيمة التخزين الآمن تتجاوز الحد المسموح");
  }
  if (!isSecure && value.length > MAX_ASYNC_VALUE_LENGTH) {
    throw new Error("قيمة التخزين تتجاوز الحد المسموح");
  }
}

export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      validateKey(key);
      if (SECURE_KEYS.has(key)) {
        return await secureStorage.getItem(key);
      }
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },

  async set(key: string, value: string): Promise<void> {
    try {
      validateKey(key);
      const isSecure = SECURE_KEYS.has(key);
      validateValue(value, isSecure);
      if (isSecure) {
        await secureStorage.setItem(key, value);
      } else {
        await AsyncStorage.setItem(key, value);
      }
    } catch {
    }
  },

  async remove(key: string): Promise<void> {
    try {
      validateKey(key);
      if (SECURE_KEYS.has(key)) {
        await secureStorage.deleteItem(key);
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch {
    }
  },

  async multiRemove(keys: string[]): Promise<void> {
    await Promise.allSettled(keys.map((k) => this.remove(k)));
  },

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async setJson<T>(key: string, value: T): Promise<void> {
    await this.set(key, JSON.stringify(value));
  },

  async clearAll(): Promise<void> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const hoxboxKeys = allKeys.filter((k) => k.startsWith("@hoxbox_"));
      if (hoxboxKeys.length > 0) {
        await AsyncStorage.multiRemove(hoxboxKeys);
      }
      for (const key of SECURE_KEYS) {
        try {
          await secureStorage.deleteItem(key);
        } catch {
        }
      }
    } catch {
    }
  },
};
