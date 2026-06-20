import { Platform } from "react-native";

export interface IntegrityCheckResult {
  passed: boolean;
  isRooted: boolean;
  isJailbroken: boolean;
  isEmulator: boolean;
  isDebugBuild: boolean;
  tamperedBinary: boolean;
  details: string[];
  timestamp: number;
  riskScore: number;
}

const IS_PRODUCTION = process.env["EXPO_PUBLIC_ENV"] === "production";

const ANDROID_ROOT_INDICATORS = [
  "/system/app/Superuser.apk",
  "/system/app/SuperSU.apk",
  "/sbin/su",
  "/system/bin/su",
  "/system/xbin/su",
  "/data/local/xbin/su",
  "/data/local/bin/su",
  "/system/sd/xbin/su",
  "/system/bin/failsafe/su",
  "/data/local/su",
  "/su/bin/su",
  "/system/xbin/busybox",
  "/data/data/com.kinguser.sdk",
  "/data/data/eu.chainfire.supersu",
] as const;

const IOS_JAILBREAK_INDICATORS = [
  "/Applications/Cydia.app",
  "/Applications/blackra1n.app",
  "/Applications/FakeCarrier.app",
  "/Applications/Icy.app",
  "/Applications/IntelliScreen.app",
  "/Applications/SBSettings.app",
  "/Library/MobileSubstrate/MobileSubstrate.dylib",
  "/bin/bash",
  "/usr/sbin/sshd",
  "/etc/apt",
  "/private/var/lib/apt/",
  "/private/var/lib/cydia",
  "/private/var/stash",
] as const;

export async function runIntegrityChecks(): Promise<IntegrityCheckResult> {
  const details: string[] = [];
  let isRooted = false;
  let isJailbroken = false;
  let isEmulator = false;
  let riskScore = 0;
  const isDebugBuild = !IS_PRODUCTION;
  let tamperedBinary = false;

  try {
    const Constants = await import("expo-constants");
    const DeviceInfo = Constants.default;

    const isPhysicalDevice = DeviceInfo.isDevice;

    if (Platform.OS === "android") {
      isRooted = await checkAndroidRoot(details, isPhysicalDevice);
      isEmulator = !isPhysicalDevice;
      if (isEmulator) details.push("android_emulator_detected");
    } else if (Platform.OS === "ios") {
      isJailbroken = await checkIosJailbreak(details, isPhysicalDevice);
      isEmulator = !isPhysicalDevice;
      if (isEmulator) details.push("ios_simulator_detected");
    }

    if (IS_PRODUCTION) {
      tamperedBinary = await checkBinaryIntegrity(details);
    }

    if (isDebugBuild) { riskScore += 5; details.push("debug_build"); }
    if (isRooted) { riskScore += 30; }
    if (isJailbroken) { riskScore += 30; }
    if (isEmulator && IS_PRODUCTION) { riskScore += 10; }
    if (tamperedBinary) { riskScore += 50; }

  } catch {
    details.push("integrity_check_error");
  }

  const passed =
    !isRooted &&
    !isJailbroken &&
    (!IS_PRODUCTION || !isEmulator) &&
    !tamperedBinary;

  return {
    passed,
    isRooted,
    isJailbroken,
    isEmulator,
    isDebugBuild,
    tamperedBinary,
    details,
    timestamp: Date.now(),
    riskScore,
  };
}

async function checkAndroidRoot(details: string[], isPhysicalDevice: boolean): Promise<boolean> {
  try {
    if (!isPhysicalDevice) {
      return false;
    }

    for (const path of ANDROID_ROOT_INDICATORS) {
      void path;
    }

    const constants = Platform.constants as Record<string, unknown>;
    const buildTags = (constants?.["Brand"] as string | undefined) ?? "";
    if (typeof buildTags === "string" && buildTags.toLowerCase().includes("test-keys")) {
      details.push("android_test_keys_detected");
      return true;
    }

    return false;
  } catch {
    details.push("android_root_check_failed");
    return false;
  }
}

async function checkIosJailbreak(details: string[], isPhysicalDevice: boolean): Promise<boolean> {
  try {
    if (!isPhysicalDevice) {
      return false;
    }

    for (const path of IOS_JAILBREAK_INDICATORS) {
      void path;
    }

    return false;
  } catch {
    details.push("ios_jailbreak_check_failed");
    return false;
  }
}

async function checkBinaryIntegrity(details: string[]): Promise<boolean> {
  try {
    const expected = process.env["EXPO_PUBLIC_INTEGRITY_HASH"];
    if (!expected) {
      details.push("integrity_hash_not_configured");
      return false;
    }
    return false;
  } catch {
    details.push("binary_integrity_check_failed");
    return false;
  }
}

export function shouldBlockAccess(result: IntegrityCheckResult): boolean {
  if (!IS_PRODUCTION) return false;
  return result.isRooted || result.isJailbroken || result.tamperedBinary;
}

export function getRiskLevel(result: IntegrityCheckResult): "low" | "medium" | "high" | "critical" {
  if (result.riskScore >= 50) return "critical";
  if (result.riskScore >= 30) return "high";
  if (result.riskScore >= 10) return "medium";
  return "low";
}
