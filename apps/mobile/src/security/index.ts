/**
 * HOXBOX Security Module Exports
 * Comprehensive mobile security suite
 */

export { sanitizeInput } from "./sanitize";
export { deviceSecurity } from "./DeviceSecurity";
export { security } from "./AppIntegrity";

// Re-exports for convenience
export { securityCenter } from "@/services/SecurityCenter";
export { secureCoinsService } from "@/services/SecureCoinsService";

// Types
export type { SecurityCheckResult, Threat, ThreatType } from "./AppIntegrity";
export type { SecurityReport, SecurityCheck, ThreatInfo } from "@/services/SecurityCenter";
