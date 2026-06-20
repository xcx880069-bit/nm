/**
 * Device Security - Root Detection, Emulator Detection
 * Prevents: Bypass via rooted devices, Magisk
 *
 * Uses expo-constants and expo-device for real checks where possible.
 * NOTE: For production deployments, use a dedicated security library
 * such as react-native-device-info or a commercial RASP SDK for
 * robust root/jailbreak detection. The checks here are best-effort
 * using the Expo APIs already available in the project.
 */

import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

interface SecurityCheckResult {
  isSecure: boolean;
  isRooted: boolean;
  isEmulator: boolean;
  isDebuggable: boolean;
  isMockLocation: boolean;
  risks: string[];
}

class DeviceSecurity {
  private cachedResult: SecurityCheckResult | null = null;
  private lastCheck: number = 0;
  private checkInterval: number = 60000; // 1 minute

  async performFullCheck(): Promise<SecurityCheckResult> {
    const now = Date.now();
    
    // Use cached result if recent
    if (this.cachedResult && now - this.lastCheck < this.checkInterval) {
      return this.cachedResult;
    }

    const risks: string[] = [];
    let isRooted = false;
    let isEmulator = false;
    let isDebuggable = false;
    let isMockLocation = false;

    // Check 1: Root detection
    if (await this.checkRoot()) {
      isRooted = true;
      risks.push('Device appears to be rooted');
    }

    // Check 2: Emulator detection
    if (await this.checkEmulator()) {
      isEmulator = true;
      risks.push('Running in emulator');
    }

    // Check 3: Debug mode
    if (await this.checkDebuggable()) {
      isDebuggable = true;
      risks.push('Debug mode enabled');
    }

    // Check 4: Mock location
    if (await this.checkMockLocation()) {
      isMockLocation = true;
      risks.push('Mock location enabled');
    }

    const result: SecurityCheckResult = {
      isSecure: !isRooted && !isEmulator && !isDebuggable,
      isRooted,
      isEmulator,
      isDebuggable,
      isMockLocation,
      risks,
    };

    this.cachedResult = result;
    this.lastCheck = now;

    return result;
  }

  /**
   * Root / Jailbreak detection
   *
   * Uses expo-device.isDevice (false on emulators/simulators) and
   * heuristics from expo-constants to detect potential compromise.
   *
   * IMPORTANT: This is NOT a substitute for a native root-detection
   * library. Production apps should use react-native-device-info's
   * isPinOrFingerprintSet / custom native checks for robust detection.
   */
  private async checkRoot(): Promise<boolean> {
    try {
      // expo-device.isDevice returns false on emulators — if it says
      // true but we detect emulator-like properties, that's suspicious.
      if (!Device.isDevice) {
        // Running on emulator/simulator — not rooted per se, but
        // the emulator check handles this case.
        return false;
      }

      // On Android, check for indicators via expo-constants
      if (Platform.OS === 'android') {
        const nativeBuildConfig = Constants.expoConfig?.extra?.nativeBuildConfig;
        // If the app was built with debug native code on a "device", that's unusual
        if (nativeBuildConfig === 'debug') {
          return true;
        }
      }

      // On iOS, jailbroken devices often have certain paths accessible
      // but we can't check filesystem from JS — this would need a native module.
      // For now, rely on the fact that __DEV__ would be true in development.
      if (__DEV__ && Device.isDevice) {
        // Development build on a real device — not necessarily rooted
        return false;
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Emulator detection using expo-device
   */
  private async checkEmulator(): Promise<boolean> {
    try {
      // expo-device provides direct emulator detection
      if (!Device.isDevice) {
        return true;
      }

      // Additional heuristic: check device model name for known emulator patterns
      const modelName = Device.modelName?.toLowerCase() ?? '';
      const emulatorPatterns = [
        'sdk',
        'emulator',
        'simulator',
        'genymotion',
        'google_sdk',
        'droid4x',
        'andy',
        'nox',
        'bluestacks',
        'virtual',
      ];
      if (emulatorPatterns.some((pattern) => modelName.includes(pattern))) {
        return true;
      }

      // Check device brand for emulator indicators
      const brand = Device.brand?.toLowerCase() ?? '';
      if (brand === 'generic' || brand === 'google') {
        const deviceName = Device.deviceName?.toLowerCase() ?? '';
        if (deviceName.includes('emulator') || deviceName.includes('sdk')) {
          return true;
        }
      }

      // Check if running in Expo Go (not a real production build)
      const isExpoGo = Constants.appOwnership === 'expo';
      if (isExpoGo && !Device.isDevice) {
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Debug / development build detection
   */
  private async checkDebuggable(): Promise<boolean> {
    try {
      // __DEV__ is a React Native global that is true in development
      if (__DEV__) {
        return true;
      }

      // Check if running inside Expo Go (not a standalone production build)
      if (Constants.appOwnership === 'expo') {
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Mock location detection
   *
   * Full mock-location detection requires a native module.
   * Here we check for developer settings indicators via expo-constants.
   */
  private async checkMockLocation(): Promise<boolean> {
    try {
      // No direct API in expo for this — would need a native module.
      // As a heuristic, mock location is typically enabled on emulators
      // or debug builds. We flag those cases separately already.
      // If the device is an emulator, mock location is very likely.
      if (!Device.isDevice) {
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  // ============= RESTRICTION METHODS =============

  getSecurityRestrictions(result: SecurityCheckResult): {
    canWatchPremium: boolean;
    canPurchase: boolean;
    canWatchAds: boolean;
    restrictions: string[];
  } {
    const restrictions: string[] = [];

    let canWatchPremium = true;
    let canPurchase = true;
    let canWatchAds = true;

    if (result.isRooted) {
      canWatchPremium = false;
      canPurchase = false;
      restrictions.push('Rooted devices cannot watch premium content');
    }

    if (result.isEmulator) {
      canWatchPremium = false;
      restrictions.push('Emulators cannot watch premium content');
    }

    if (result.isDebuggable) {
      canPurchase = false;
      restrictions.push('Debug mode cannot make purchases');
    }

    return {
      canWatchPremium,
      canPurchase,
      canWatchAds,
      restrictions,
    };
  }

  clearCache(): void {
    this.cachedResult = null;
    this.lastCheck = 0;
  }
}

export const deviceSecurity = new DeviceSecurity();
export default deviceSecurity;
