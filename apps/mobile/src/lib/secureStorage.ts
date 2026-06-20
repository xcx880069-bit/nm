/**
 * SecureStorage — Platform-aware wrapper
 * Native: expo-secure-store (Keychain/Keystore)
 * Web:    localStorage with key prefix (graceful fallback)
 */
import { Platform } from "react-native";

const WEB_PREFIX = "__hoxbox_secure__";

async function webGet(key: string): Promise<string | null> {
  try {
    return localStorage.getItem(WEB_PREFIX + key);
  } catch {
    return null;
  }
}

async function webSet(key: string, value: string): Promise<void> {
  try {
    localStorage.setItem(WEB_PREFIX + key, value);
  } catch {}
}

async function webDelete(key: string): Promise<void> {
  try {
    localStorage.removeItem(WEB_PREFIX + key);
  } catch {}
}

let _SecureStore: typeof import("expo-secure-store") | null = null;
let _options: Record<string, unknown> = {};

async function getNativeStore() {
  if (_SecureStore) return _SecureStore;
  try {
    _SecureStore = await import("expo-secure-store");
    _options = { keychainAccessible: _SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  } catch {
    _SecureStore = null;
  }
  return _SecureStore;
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === "web") return webGet(key);
    const store = await getNativeStore();
    if (!store) return webGet(key);
    try {
      return await store.getItemAsync(key, _options as import("expo-secure-store").SecureStoreOptions);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") return webSet(key, value);
    const store = await getNativeStore();
    if (!store) return webSet(key, value);
    try {
      await store.setItemAsync(key, value, _options as import("expo-secure-store").SecureStoreOptions);
    } catch {}
  },

  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === "web") return webDelete(key);
    const store = await getNativeStore();
    if (!store) return webDelete(key);
    try {
      await store.deleteItemAsync(key, _options as import("expo-secure-store").SecureStoreOptions);
    } catch {}
  },
};

export default secureStorage;
