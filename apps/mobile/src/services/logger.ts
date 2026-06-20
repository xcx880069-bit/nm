type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: number;
  context?: Record<string, unknown>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

const IS_PRODUCTION = process.env["EXPO_PUBLIC_ENV"] === "production";

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  fatal: 4,
};

const MIN_LOG_LEVEL: LogLevel = IS_PRODUCTION ? "warn" : "debug";

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[MIN_LOG_LEVEL];
}

function serializeError(error: unknown): LogEntry["error"] | undefined {
  if (!error) return undefined;
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: IS_PRODUCTION ? undefined : error.stack,
    };
  }
  return { name: "UnknownError", message: String(error) };
}

function formatEntry(entry: LogEntry): string {
  const ts = new Date(entry.timestamp).toISOString();
  const ctx = entry.context ? ` ${JSON.stringify(entry.context)}` : "";
  const err = entry.error ? ` [${entry.error.name}: ${entry.error.message}]` : "";
  return `[${ts}] [${entry.level.toUpperCase()}] ${entry.message}${ctx}${err}`;
}

class Logger {
  private tag: string;

  constructor(tag = "SONDAY") {
    this.tag = tag;
  }

  private log(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    error?: unknown,
  ) {
    if (!shouldLog(level)) return;

    const entry: LogEntry = {
      level,
      message: `[${this.tag}] ${message}`,
      timestamp: Date.now(),
      context,
      error: serializeError(error),
    };

    if (!IS_PRODUCTION) {
      const formatted = formatEntry(entry);
      switch (level) {
        case "debug":
        case "info":
          // eslint-disable-next-line no-console
          console.info(formatted);
          break;
        case "warn":
          // eslint-disable-next-line no-console
          console.warn(formatted);
          break;
        case "error":
        case "fatal":
          // eslint-disable-next-line no-console
          console.error(formatted);
          break;
      }
    }

    if (IS_PRODUCTION && (level === "error" || level === "fatal")) {
      void reportToMonitoring(entry);
    }
  }

  debug(message: string, context?: Record<string, unknown>) {
    this.log("debug", message, context);
  }

  info(message: string, context?: Record<string, unknown>) {
    this.log("info", message, context);
  }

  warn(message: string, context?: Record<string, unknown>, error?: unknown) {
    this.log("warn", message, context, error);
  }

  error(message: string, error?: unknown, context?: Record<string, unknown>) {
    this.log("error", message, context, error);
  }

  fatal(message: string, error?: unknown, context?: Record<string, unknown>) {
    this.log("fatal", message, context, error);
  }

  child(tag: string): Logger {
    return new Logger(`${this.tag}:${tag}`);
  }
}

async function reportToMonitoring(_entry: LogEntry): Promise<void> {
  // In production: wire to Sentry, Datadog, or other monitoring service
  // const { monitoring } = await import("./monitoring");
  // monitoring.captureMessage(entry.message, entry.level === "fatal" ? "fatal" : "error");
}

export const logger = new Logger();
export { Logger };
