/**
 * HOXBOX - Native Security Bridge
 * Native module for critical security checks
 * 
 * Features:
 * - Root/Jailbreak detection (iOS/Android)
 * - Frida detection
 * - App signature verification
 * - Secure keychain access
 * - Biometric authentication
 * - Hardware-backed encryption
 */

import { NativeModules, Platform } from 'react-native';

// Types
export interface RootDetectionResult {
  isRooted: boolean;
  detectionType: string;
  confidence: number;
}

export interface FridaDetectionResult {
  isDetected: boolean;
  detectionMethod: string;
}

export interface SignatureResult {
  isValid: boolean;
  signature: string;
  debug?: boolean;
  error?: string;
}

export interface BiometricResult {
  success: boolean;
  type?: 'FaceID' | 'TouchID' | 'OpticID' | 'Biometric';
  error?: string;
}

export interface BiometricAvailability {
  available: boolean;
  type: string;
  status?: string;
  error?: string;
}

// Native module interface
interface NativeSecurityModule {
  // Root Detection (Both Platforms)
  isDeviceRooted(): Promise<boolean>;
  
  // Frida Detection (Both Platforms)
  isFridaRunning(): Promise<boolean>;
  
  // App Signature (Both Platforms)
  verifyAppSignature(): Promise<SignatureResult>;
  
  // Secure Random (Both Platforms)
  generateSecureRandom(length: number): Promise<string>;
  
  // Keychain/Keystore (Both Platforms)
  setSecureItem(key: string, value: string): Promise<boolean>;
  getSecureItem(key: string): Promise<string | null>;
  deleteSecureItem(key: string): Promise<boolean>;
  
  // Biometric Authentication (Both Platforms)
  isBiometricAvailable(): Promise<BiometricAvailability>;
  authenticateBiometric(reason: string): Promise<BiometricResult>;
  
  // Encryption (Both Platforms)
  encryptData(data: string, key: string): Promise<string>;
  decryptData(encryptedData: string, key: string): Promise<string>;
}

// Get native module
const NativeSecurity: NativeSecurityModule | undefined = 
  NativeModules.HoxboxSecurity;

// Enhanced fallback for development
const FallbackNativeSecurity: NativeSecurityModule = {
  async isDeviceRooted(): Promise<boolean> {
    console.log('[NativeSecurity] Using fallback root detection');
    // In production, this would use actual native checks
    return false;
  },
  
  async isFridaRunning(): Promise<boolean> {
    console.log('[NativeSecurity] Using fallback Frida detection');
    return false;
  },
  
  async verifyAppSignature(): Promise<SignatureResult> {
    return { isValid: true, signature: 'dev_signature', debug: true };
  },
  
  async generateSecureRandom(length: number): Promise<string> {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => chars[byte % chars.length]).join('');
  },
  
  async setSecureItem(key: string, value: string): Promise<boolean> {
    try {
      localStorage.setItem(`hoxbox_secure_${key}`, value);
      return true;
    } catch {
      return false;
    }
  },
  
  async getSecureItem(key: string): Promise<string | null> {
    try {
      return localStorage.getItem(`hoxbox_secure_${key}`);
    } catch {
      return null;
    }
  },
  
  async deleteSecureItem(key: string): Promise<boolean> {
    try {
      localStorage.removeItem(`hoxbox_secure_${key}`);
      return true;
    } catch {
      return false;
    }
  },
  
  async isBiometricAvailable(): Promise<BiometricAvailability> {
    return { 
      available: false, 
      type: 'None',
      error: 'Biometrics not available in development'
    };
  },
  
  async authenticateBiometric(reason: string): Promise<BiometricResult> {
    return { 
      success: false, 
      error: 'Biometrics not available in development'
    };
  },
  
  async encryptData(data: string, key: string): Promise<string> {
    // Fallback to Base64 encoding
    return btoa(unescape(encodeURIComponent(data)));
  },
  
  async decryptData(encryptedData: string, key: string): Promise<string> {
    try {
      return decodeURIComponent(escape(atob(encryptedData)));
    } catch {
      return encryptedData;
    }
  },
};

// Export native module or fallback
export const nativeSecurity = NativeSecurity || FallbackNativeSecurity;

// Export singleton with helper methods
export const nativeSecurityService = {
  // Quick root check
  async isSecure(): Promise<boolean> {
    try {
      const [isRooted, isFrida, signature] = await Promise.all([
        nativeSecurity.isDeviceRooted(),
        nativeSecurity.isFridaRunning(),
        nativeSecurity.verifyAppSignature(),
      ]);
      
      return !isRooted && !isFrida && signature.isValid;
    } catch {
      return false;
    }
  },
  
  // Get security status
  async getSecurityStatus(): Promise<{
    isRooted: boolean;
    isFridaDetected: boolean;
    isSignatureValid: boolean;
    isBiometricAvailable: boolean;
  }> {
    try {
      const [isRooted, isFrida, signature, biometric] = await Promise.all([
        nativeSecurity.isDeviceRooted(),
        nativeSecurity.isFridaRunning(),
        nativeSecurity.verifyAppSignature(),
        nativeSecurity.isBiometricAvailable(),
      ]);
      
      return {
        isRooted,
        isFridaDetected: isFrida,
        isSignatureValid: signature.isValid,
        isBiometricAvailable: biometric.available,
      };
    } catch {
      return {
        isRooted: false,
        isFridaDetected: false,
        isSignatureValid: false,
        isBiometricAvailable: false,
      };
    }
  },
};

export default nativeSecurity;
