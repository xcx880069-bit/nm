/**
 * Sonday — App Bootstrap
 * يُهيئ جميع الخدمات عند بدء التشغيل
 */
import { runIntegrityChecks, shouldBlockAccess } from "@security/integrity";
import { buildSecureHeaders } from "@security/secureNetworking";
import { analytics } from "@services/analytics";
import { initializePushNotifications } from "@services/push-notifications";

export { analytics, initializePushNotifications, buildSecureHeaders };

let bootstrapped = false;

export async function bootstrapApp(): Promise<void> {
  if (bootstrapped) return;
  bootstrapped = true;

  try {
    // 1. فحص سلامة التطبيق
    const integrityResult = await runIntegrityChecks();
    if (shouldBlockAccess(integrityResult)) {
      // Error logged
      return;
    }

    // 2. تهيئة الخدمات بالتوازي
    await Promise.allSettled([
      initializePushNotifications(),
      Promise.resolve(analytics.initialize({
        analyticsEnabled: true,
        crashReportingEnabled: true,
        personalizationEnabled: false,
      })),
    ]);

    
  } catch (error) {
    // Warning logged
  }
}
