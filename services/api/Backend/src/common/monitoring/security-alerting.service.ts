/**
 * HOXBOX - Security Alerting & SIEM Configuration
 * Real-time security monitoring and alerting
 */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Alert severity levels
export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// Alert types
export enum AlertType {
  BRUTE_FORCE = 'BRUTE_FORCE',
  VPN_DETECTED = 'VPN_DETECTED',
  SUSPICIOUS_LOGIN = 'SUSPICIOUS_LOGIN',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  PAYMENT_FRAUD = 'PAYMENT_FRAUD',
  TOKEN_COMPROMISED = 'TOKEN_COMPROMISED',
  INJECTION_ATTEMPT = 'INJECTION_ATTEMPT',
  ANOMALY_DETECTED = 'ANOMALY_DETECTED',
}

export interface SecurityAlert {
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  userId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
  timestamp: Date;
}

/**
 * Security Alerting Service
 */
@Injectable()
export class SecurityAlertingService {
  constructor(private configService: ConfigService) {}

  /**
   * Send security alert
   */
  async sendAlert(alert: SecurityAlert): Promise<void> {
    // Log to console in development
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[SECURITY ALERT] ${alert.severity.toUpperCase()}: ${alert.message}`);
      return;
    }

    // Send to multiple channels in production
    await Promise.all([
      this.sendToSentry(alert),
      this.sendToSlack(alert),
      this.sendToDatadog(alert),
      this.logToDatabase(alert),
    ]);
  }

  /**
   * Send to Sentry
   */
  private async sendToSentry(alert: SecurityAlert): Promise<void> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const Sentry = await (import('@sentry/node' as string) as Promise<any>);
      Sentry.captureMessage(
        `[${alert.severity.toUpperCase()}] ${alert.message}`,
        {
          level: this.severityToSentryLevel(alert.severity),
          extra: {
            type: alert.type,
            userId: alert.userId,
            ipAddress: alert.ipAddress,
            metadata: alert.metadata,
          },
        }
      );
    } catch (error) {
      console.error('Failed to send alert to Sentry:', error);
    }
  }

  /**
   * Send to Slack
   */
  private async sendToSlack(alert: SecurityAlert): Promise<void> {
    const webhookUrl = this.configService.get<string>('SLACK_WEBHOOK_URL');
    if (!webhookUrl) return;

    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: this.formatSlackMessage(alert),
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: `🔒 Security Alert: ${alert.type}`,
                emoji: true,
              },
            },
            {
              type: 'section',
              fields: [
                { type: 'mrkdwn', text: `*Severity:*\n${alert.severity.toUpperCase()}` },
                { type: 'mrkdwn', text: `*Type:*\n${alert.type}` },
                { type: 'mrkdwn', text: `*Time:*\n${alert.timestamp.toISOString()}` },
                { type: 'mrkdwn', text: `*IP:*\n${alert.ipAddress || 'N/A'}` },
              ],
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `\`\`\`${alert.message}\`\`\``,
              },
            },
          ],
        }),
      });
    } catch (error) {
      console.error('Failed to send alert to Slack:', error);
    }
  }

  /**
   * Send to Datadog
   */
  private async sendToDatadog(alert: SecurityAlert): Promise<void> {
    const apiKey = this.configService.get<string>('DATADOG_API_KEY');
    if (!apiKey) return;

    try {
      await fetch('https://api.datadoghq.com/api/v1/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'DD-API-KEY': apiKey,
        },
        body: JSON.stringify({
          title: `[${alert.severity.toUpperCase()}] ${alert.type}`,
          text: alert.message,
          alert_type: this.severityToDatadogType(alert.severity),
          tags: [
            `severity:${alert.severity}`,
            `type:${alert.type}`,
            'security:true',
          ],
          source: 'hoxbox-api',
        }),
      });
    } catch (error) {
      console.error('Failed to send alert to Datadog:', error);
    }
  }

  /**
   * Log to database for SIEM
   */
  private async logToDatabase(alert: SecurityAlert): Promise<void> {
    // This would log to a SIEM database or Elasticsearch
    console.log('[SIEM]', JSON.stringify({
      '@timestamp': alert.timestamp.toISOString(),
      'event.kind': 'alert',
      'event.category': 'security',
      'event.type': alert.type,
      'log.level': alert.severity,
      'message': alert.message,
      'source.ip': alert.ipAddress,
      'user.id': alert.userId,
      ...alert.metadata,
    }));
  }

  private formatSlackMessage(alert: SecurityAlert): string {
    const emoji = {
      [AlertSeverity.LOW]: 'ℹ️',
      [AlertSeverity.MEDIUM]: '⚠️',
      [AlertSeverity.HIGH]: '🚨',
      [AlertSeverity.CRITICAL]: '🔴',
    };
    return `${emoji[alert.severity]} *${alert.severity.toUpperCase()}* Security Alert\n\n*Type:* ${alert.type}\n*Message:* ${alert.message}\n*IP:* ${alert.ipAddress || 'N/A'}\n*Time:* ${alert.timestamp.toISOString()}`;
  }

  private severityToSentryLevel(severity: AlertSeverity): string {
    const map = {
      [AlertSeverity.LOW]: 'info',
      [AlertSeverity.MEDIUM]: 'warning',
      [AlertSeverity.HIGH]: 'error',
      [AlertSeverity.CRITICAL]: 'fatal',
    };
    return map[severity];
  }

  private severityToDatadogType(severity: AlertSeverity): string {
    const map = {
      [AlertSeverity.LOW]: 'info',
      [AlertSeverity.MEDIUM]: 'warning',
      [AlertSeverity.HIGH]: 'error',
      [AlertSeverity.CRITICAL]: 'error',
    };
    return map[severity];
  }
}

// Quick alert helpers
export const createAlert = (
  type: AlertType,
  severity: AlertSeverity,
  message: string,
  metadata?: { userId?: string; ipAddress?: string }
): SecurityAlert => ({
  type,
  severity,
  message,
  userId: metadata?.userId,
  ipAddress: metadata?.ipAddress,
  timestamp: new Date(),
});

// Predefined alert creators
export const alertBruteForce = (ipAddress: string, userId?: string) =>
  createAlert(
    AlertType.BRUTE_FORCE,
    AlertSeverity.HIGH,
    `Brute force detected from ${ipAddress}`,
    { ipAddress, userId }
  );

export const alertVpnDetected = (ipAddress: string, userId?: string) =>
  createAlert(
    AlertType.VPN_DETECTED,
    AlertSeverity.MEDIUM,
    `VPN/Proxy detected from ${ipAddress}`,
    { ipAddress, userId }
  );

export const alertSuspiciousLogin = (ipAddress: string, userId: string, location: string) =>
  createAlert(
    AlertType.SUSPICIOUS_LOGIN,
    AlertSeverity.HIGH,
    `Suspicious login from ${location} (${ipAddress})`,
    { ipAddress, userId }
  );

export const alertInjectionAttempt = (ipAddress: string, payload: string) =>
  createAlert(
    AlertType.INJECTION_ATTEMPT,
    AlertSeverity.CRITICAL,
    `Injection attempt detected: ${payload.substring(0, 100)}`,
    { ipAddress }
  );

export const alertPaymentFraud = (userId: string, amount: number) =>
  createAlert(
    AlertType.PAYMENT_FRAUD,
    AlertSeverity.HIGH,
    `Potential payment fraud: ${amount} coins attempt`,
    { userId }
  );
