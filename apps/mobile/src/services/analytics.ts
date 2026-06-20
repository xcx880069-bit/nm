type EventCategory =
  | "auth"
  | "content"
  | "coins"
  | "navigation"
  | "video"
  | "search"
  | "settings"
  | "error"
  | "performance";

interface AnalyticsEvent {
  category: EventCategory;
  action: string;
  label?: string;
  value?: number;
  properties?: Record<string, string | number | boolean>;
}

interface ConsentSettings {
  analyticsEnabled: boolean;
  crashReportingEnabled: boolean;
  personalizationEnabled: boolean;
}

const IS_PRODUCTION = process.env["EXPO_PUBLIC_ENV"] === "production";

class AnalyticsService {
  private consent: ConsentSettings = {
    analyticsEnabled: false,
    crashReportingEnabled: false,
    personalizationEnabled: false,
  };
  private queue: AnalyticsEvent[] = [];
  private initialized = false;
  private sessionId: string = generateSessionId();

  initialize(consent: ConsentSettings): void {
    this.consent = consent;
    this.initialized = true;

    if (consent.analyticsEnabled && this.queue.length > 0) {
      const pending = [...this.queue];
      this.queue = [];
      pending.forEach((e) => void this.sendEvent(e));
    }
  }

  updateConsent(consent: Partial<ConsentSettings>): void {
    this.consent = { ...this.consent, ...consent };
  }

  track(event: AnalyticsEvent): void {
    if (!this.initialized || !this.consent.analyticsEnabled) {
      if (!this.initialized) this.queue.push(event);
      return;
    }
    void this.sendEvent(event);
  }

  trackAuthEvent(action: string, properties?: AnalyticsEvent["properties"]) {
    this.track({ category: "auth", action, properties });
  }

  trackContentEvent(
    action: string,
    label?: string,
    properties?: AnalyticsEvent["properties"],
  ) {
    this.track({ category: "content", action, label, properties });
  }

  trackVideoEvent(
    action: string,
    episodeId: string,
    positionMs?: number,
    properties?: AnalyticsEvent["properties"],
  ) {
    this.track({
      category: "video",
      action,
      label: episodeId,
      value: positionMs,
      properties,
    });
  }

  trackCoinEvent(action: string, amount?: number) {
    this.track({ category: "coins", action, value: amount });
  }

  trackError(
    errorType: string,
    message: string,
    properties?: AnalyticsEvent["properties"],
  ) {
    this.track({
      category: "error",
      action: errorType,
      label: message,
      properties,
    });
  }

  trackPerformance(metric: string, valueMs: number, context?: string) {
    this.track({
      category: "performance",
      action: metric,
      label: context,
      value: valueMs,
    });
  }

  newSession(): void {
    this.sessionId = generateSessionId();
  }

  private async sendEvent(event: AnalyticsEvent): Promise<void> {
    if (!IS_PRODUCTION) {
      return;
    }

    const payload = {
      ...event,
      sessionId: this.sessionId,
      timestamp: Date.now(),
      appVersion: process.env["EXPO_PUBLIC_APP_VERSION"] ?? "1.0.0",
      environment: "production",
    };

    void payload;
    // Pluggable: wire to Firebase Analytics, Amplitude, Mixpanel, etc.
  }

  reset(): void {
    this.queue = [];
    this.initialized = false;
    this.consent = {
      analyticsEnabled: false,
      crashReportingEnabled: false,
      personalizationEnabled: false,
    };
    this.sessionId = generateSessionId();
  }
}

function generateSessionId(): string {
  // Use crypto for secure random
  const idArray = new Uint8Array(7);
  crypto.getRandomValues(idArray);
  return `${Date.now()}-${Array.from(idArray, b => b.toString(36)).join('')}`;
}

export const analytics = new AnalyticsService();
export { AnalyticsService };
export type { AnalyticsEvent, ConsentSettings, EventCategory };
