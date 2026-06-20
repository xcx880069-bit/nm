/**
 * HOXBOX - Structured Logging Service
 * JSON logging for production observability
 */

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
  FATAL = 'fatal',
}

export enum LogCategory {
  AUTH = 'auth',
  PAYMENT = 'payment',
  SECURITY = 'security',
  API = 'api',
  DATABASE = 'database',
  CACHE = 'cache',
}

class StructuredLogger {
  private serviceName: string;
  private version: string;

  constructor() {
    this.serviceName = process.env.SERVICE_NAME || 'hoxbox-api';
    this.version = process.env.APP_VERSION || '1.0.0';
  }

  private formatLog(
    level: LogLevel,
    message: string,
    category: string,
    meta: Record<string, unknown> = {},
  ): string {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      message,
      category,
      service: this.serviceName,
      version: this.version,
      environment: process.env.NODE_ENV || 'development',
      ...meta,
    });
  }

  debug(message: string, meta: Record<string, unknown> = {}): void {
    if (process.env.LOG_LEVEL !== 'debug') return;
    console.debug(this.formatLog(LogLevel.DEBUG, message, LogCategory.API, meta));
  }

  info(message: string, category = LogCategory.API, meta: Record<string, unknown> = {}): void {
    console.info(this.formatLog(LogLevel.INFO, message, category, meta));
  }

  warn(message: string, category = LogCategory.API, meta: Record<string, unknown> = {}): void {
    console.warn(this.formatLog(LogLevel.WARN, message, category, meta));
  }

  error(message: string, error?: Error, meta: Record<string, unknown> = {}): void {
    const logMeta = error
      ? { ...meta, error: { name: error.name, message: error.message, stack: error.stack } }
      : meta;
    console.error(this.formatLog(LogLevel.ERROR, message, LogCategory.API, logMeta));
  }

  // Security logging
  security(message: string, meta: Record<string, unknown> = {}): void {
    console.info(this.formatLog(LogLevel.INFO, message, LogCategory.SECURITY, meta));
  }

  // Payment logging
  payment(message: string, meta: Record<string, unknown> = {}): void {
    console.info(this.formatLog(LogLevel.INFO, message, LogCategory.PAYMENT, meta));
  }

  // Auth logging
  auth(message: string, meta: Record<string, unknown> = {}): void {
    console.info(this.formatLog(LogLevel.INFO, message, LogCategory.AUTH, meta));
  }
}

export const logger = new StructuredLogger();
