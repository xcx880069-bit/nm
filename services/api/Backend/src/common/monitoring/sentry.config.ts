/**
 * HOXBOX - Sentry Monitoring Configuration
 * Production-grade error tracking and performance monitoring
 */

import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

export const initializeSentry = () => {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    integrations: [
      nodeProfilingIntegration(),
      new Sentry.Integrations.Http({ tracing: true }),
      new Sentry.Integrations.Express(),
    ],
    environment: process.env.NODE_ENV,
    release: process.env.APP_VERSION || '1.0.0',
    ignoreErrors: ['Non-Error promise rejection', 'Network request failed'],
    beforeSend: (event) => {
      if (event.request?.url?.includes('/health')) return null;
      return event;
    },
  });
};

// Custom Error Classes
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public code?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

export class RateLimitError extends AppError {
  constructor(public retryAfter?: number) {
    super('Rate limit exceeded', 429, 'RATE_LIMIT_ERROR');
    this.name = 'RateLimitError';
  }
}

export const trackMetric = (name: string, value: number, tags?: Record<string, string>) => {
  Sentry.metricsGauge(name, value, { tags });
};
