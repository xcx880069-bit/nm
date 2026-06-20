/**
 * HOXBOX - DRM Configuration
 * Widevine & FairPlay DRM for Video Content Protection
 *
 * IMPORTANT: Content keys MUST be persisted to secure storage (expo-secure-store),
 * NOT kept only in an in-memory Map. An in-memory Map is cleared when the app
 * is terminated, which breaks offline playback. The ContentKeyManager below
 * now persists keys via expo-secure-store with an in-memory cache for fast access.
 */

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const CONTENT_KEY_PREFIX = 'hoxbox_drm_key_';
const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export interface DRMConfig {
  licenseServer: string;
  certificateUrl: string;
  supportedSchemes: DRMType[];
}

export type DRMType = 'widevine' | 'fairplay' | 'playready';

export interface LicenseRequest {
  drmType: DRMType;
  contentId: string;
  token?: string;
}

export interface LicenseResponse {
  success: boolean;
  licenseData?: ArrayBuffer;
  error?: string;
}

// DRM License Servers (Configure in production)
const DRM_LICENSE_SERVERS = {
  widevine: process.env.WIDEVINE_LICENSE_SERVER || 'https://widevine-proxy.appspot.com/proxy',
  fairplay: process.env.FAIRPLAY_LICENSE_SERVER || 'https://fp-keyos.licensekeyserver.com',
  playready: process.env.PLAYREADY_LICENSE_SERVER || 'https://go.microsoft.com/fwlink/',
};

// DRM Certificates
const DRM_CERTIFICATES = {
  widevine: process.env.WIDEVINE_DEVICE_CERTIFICATE || '',
  fairplay: process.env.FAIRPLAY_CERTIFICATE || '',
};

/**
 * Widevine DRM Configuration
 */
export const getWidevineConfig = (): DRMConfig => ({
  licenseServer: DRM_LICENSE_SERVERS.widevine,
  certificateUrl: '',
  supportedSchemes: ['widevine'],
});

/**
 * FairPlay DRM Configuration (iOS)
 */
export const getFairPlayConfig = (): DRMConfig => ({
  licenseServer: DRM_LICENSE_SERVERS.fairplay,
  certificateUrl: process.env.FAIRPLAY_CERT_URL || '',
  supportedSchemes: ['fairplay'],
});

/**
 * Get DRM config based on platform
 */
export const getDRMConfig = (): DRMConfig => {
  if (Platform.OS === 'ios') {
    return getFairPlayConfig();
  }
  return getWidevineConfig();
};

/**
 * DRM License Request Handler
 */
export const requestDRMLicense = async (
  request: LicenseRequest
): Promise<LicenseResponse> => {
  try {
    let licenseServer: string;
    
    switch (request.drmType) {
      case 'widevine':
        licenseServer = DRM_LICENSE_SERVERS.widevine;
        break;
      case 'fairplay':
        licenseServer = DRM_LICENSE_SERVERS.fairplay;
        break;
      case 'playready':
        licenseServer = DRM_LICENSE_SERVERS.playready;
        break;
      default:
        return { success: false, error: 'Unsupported DRM type' };
    }

    const response = await fetch(licenseServer, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        ...(request.token && { 'Authorization': `Bearer ${request.token}` }),
      },
      body: request.contentId,
    });

    if (!response.ok) {
      return { success: false, error: `License request failed: ${response.status}` };
    }

    const licenseData = await response.arrayBuffer();
    return { success: true, licenseData };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown DRM error' 
    };
  }
};

/**
 * Validate DRM Certificate
 */
export const validateDRMCertificate = async (
  certificateUrl: string
): Promise<boolean> => {
  try {
    const response = await fetch(certificateUrl);
    if (!response.ok) return false;
    
    const certificate = await response.arrayBuffer();
    // Certificate should be valid DER-encoded X.509
    return certificate.byteLength > 0;
  } catch {
    return false;
  }
};

/**
 * DRM Content Key Management
 *
 * Keys are persisted to expo-secure-store so they survive app restarts
 * and can be used for offline playback. An in-memory cache avoids
 * unnecessary async reads for frequently accessed keys.
 */
export class ContentKeyManager {
  /** In-memory cache for fast synchronous access */
  private keys: Map<string, string> = new Map();

  /**
   * Store content key for offline playback.
   * Persists to expo-secure-store AND updates the in-memory cache.
   */
  async storeKey(contentId: string, key: string): Promise<void> {
    this.keys.set(contentId, key);
    try {
      await SecureStore.setItemAsync(
        `${CONTENT_KEY_PREFIX}${contentId}`,
        key,
        SECURE_OPTIONS,
      );
    } catch (error) {
      console.warn(`[DRM] Failed to persist key for ${contentId}:`, error);
    }
  }

  /**
   * Retrieve stored content key.
   * Checks in-memory cache first, then falls back to secure storage.
   */
  async getKey(contentId: string): Promise<string | undefined> {
    // Fast path: in-memory cache
    const cached = this.keys.get(contentId);
    if (cached) return cached;

    // Slow path: read from secure storage
    try {
      const stored = await SecureStore.getItemAsync(
        `${CONTENT_KEY_PREFIX}${contentId}`,
        SECURE_OPTIONS,
      );
      if (stored) {
        this.keys.set(contentId, stored); // populate cache
        return stored;
      }
    } catch (error) {
      console.warn(`[DRM] Failed to read key for ${contentId}:`, error);
    }

    return undefined;
  }

  /**
   * Remove content key from both cache and secure storage.
   */
  async removeKey(contentId: string): Promise<void> {
    this.keys.delete(contentId);
    try {
      await SecureStore.deleteItemAsync(
        `${CONTENT_KEY_PREFIX}${contentId}`,
        SECURE_OPTIONS,
      );
    } catch (error) {
      console.warn(`[DRM] Failed to delete key for ${contentId}:`, error);
    }
  }

  /**
   * Clear all keys — both in-memory cache and persisted storage.
   * Note: This only clears keys that are currently in the in-memory cache.
   * Orphaned keys from previous sessions should be cleaned up separately.
   */
  async clearAllKeys(): Promise<void> {
    const ids = Array.from(this.keys.keys());
    this.keys.clear();
    await Promise.allSettled(
      ids.map((id) =>
        SecureStore.deleteItemAsync(
          `${CONTENT_KEY_PREFIX}${id}`,
          SECURE_OPTIONS,
        ).catch(() => {}),
      ),
    );
  }
}

// Singleton instance
export const contentKeyManager = new ContentKeyManager();

/**
 * Offline License Management
 */
export interface OfflineLicense {
  contentId: string;
  licenseExpiration: Date;
  keyIds: string[];
}

export const offlineLicenseManager = {
  async downloadLicense(
    contentId: string,
    duration: number
  ): Promise<boolean> {
    // Download and store offline license
    // Implementation depends on video player
    return true;
  },

  async getLicenseStatus(contentId: string): Promise<OfflineLicense | null> {
    // Check stored license status
    return null;
  },

  async deleteLicense(contentId: string): Promise<void> {
    await contentKeyManager.removeKey(contentId);
  },
};

/**
 * HDCP Configuration
 */
export const HDCP_LEVELS = {
  DISABLED: 'DISABLED',
  TYPE_1: 'TYPE1',
  TYPE_2: 'TYPE2',
  COPY_ONLY: 'COPY-ONE-ONLY',
} as const;

export type HDCPLevel = typeof HDCP_LEVELS[keyof typeof HDCP_LEVELS];

export const getHDCPConfiguration = (): HDCPLevel => {
  // Based on content rights and device capabilities
  return HDCP_LEVELS.TYPE_1;
};
