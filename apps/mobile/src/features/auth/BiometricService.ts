/**
 * HOXBOX - Biometric Authentication Service
 * @updated 2026-06-17
 */

import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';
const BIOMETRIC_USER_ID_KEY = 'biometric_user_id';

export interface BiometricResult {
  success: boolean;
  error?: string;
}

export interface BiometricCapabilities {
  hasHardware: boolean;
  isEnrolled: boolean;
  supportedTypes: ('fingerprint' | 'facial' | 'iris')[];
}

class BiometricService {
  private isSupported = false;
  private capabilities: BiometricCapabilities | null = null;
  private static instance: BiometricService | null = null;

  /**
   * Get singleton instance
   */
  static getInstance(): BiometricService {
    if (!BiometricService.instance) {
      BiometricService.instance = new BiometricService();
      BiometricService.instance.initialize();
    }
    return BiometricService.instance;
  }

  /**
   * Check if biometric is available
   */
  static async isAvailable(): Promise<boolean> {
    const instance = BiometricService.getInstance();
    return instance.isSupported;
  }

  /**
   * Authenticate with biometric
   */
  static async authenticate(promptMessage: string): Promise<boolean> {
    const instance = BiometricService.getInstance();
    const result = await instance.authenticate({ promptMessage });
    return result.success;
  }

  /**
   * Initialize biometric service and check capabilities
   */
  async initialize(): Promise<BiometricCapabilities> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await this.getSupportedTypes();

      this.capabilities = {
        hasHardware,
        isEnrolled,
        supportedTypes,
      };

      this.isSupported = hasHardware && isEnrolled;
      return this.capabilities;
    } catch (error) {
      console.error('Biometric initialization error:', error);
      return {
        hasHardware: false,
        isEnrolled: false,
        supportedTypes: [],
      };
    }
  }

  /**
   * Get supported biometric types
   */
  private async getSupportedTypes(): Promise<BiometricCapabilities['supportedTypes']> {
    const types: BiometricCapabilities['supportedTypes'] = [];
    
    // Check for each biometric type
    // Note: This is a simplified check
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Check biometric types',
        cancelLabel: 'Cancel',
        disableDeviceFallback: true,
      });
      
      if (result.success) {
        // If authenticate works, hardware exists
        types.push('fingerprint');
      }
    } catch {
      // Type detection
    }

    return types;
  }

  /**
   * Authenticate user with biometrics
   */
  async authenticate(options?: {
    promptMessage?: string;
    fallbackLabel?: string;
    cancelLabel?: string;
  }): Promise<BiometricResult> {
    if (!this.isSupported) {
      return {
        success: false,
        error: 'Biometric authentication not supported',
      };
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: options?.promptMessage || 'Verify your identity',
        fallbackLabel: options?.fallbackLabel || 'Use PIN',
        cancelLabel: options?.cancelLabel || 'Cancel',
        disableDeviceFallback: false,
        requireExpansion: true,
      });

      if (result.success) {
        return { success: true };
      }

      return {
        success: false,
        error: result.error || 'Authentication failed',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Enable biometric for a user
   */
  async enable(userId: string): Promise<boolean> {
    try {
      // Store biometric preference
      await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
      await SecureStore.setItemAsync(BIOMETRIC_USER_ID_KEY, userId);
      return true;
    } catch (error) {
      console.error('Failed to enable biometric:', error);
      return false;
    }
  }

  /**
   * Disable biometric for a user
   */
  async disable(): Promise<boolean> {
    try {
      await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY);
      await SecureStore.deleteItemAsync(BIOMETRIC_USER_ID_KEY);
      return true;
    } catch (error) {
      console.error('Failed to disable biometric:', error);
      return false;
    }
  }

  /**
   * Check if biometric is enabled
   */
  async isEnabled(): Promise<boolean> {
    try {
      const value = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
      return value === 'true';
    } catch {
      return false;
    }
  }

  /**
   * Check if biometric is available
   */
  checkAvailability(): boolean {
    return this.isSupported;
  }

  /**
   * Get capabilities
   */
  getCapabilities(): BiometricCapabilities | null {
    return this.capabilities;
  }
}

export const biometricService = new BiometricService();
export default biometricService;
