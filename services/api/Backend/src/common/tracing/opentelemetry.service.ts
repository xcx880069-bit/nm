/**
 * HOXBOX - OpenTelemetry Tracing Configuration
 * Distributed tracing for microservices
 */

import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { SEMRESATTRS_SERVICE_NAME, SEMRESATTRS_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { BatchSpanProcessor, ConsoleSpanExporter } from '@opentelemetry/sdk-trace-base';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';

@Injectable()
export class OpenTelemetryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OpenTelemetryService.name);
  private sdk: NodeSDK | null = null;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    try {
      const serviceName = this.configService.get<string>('OTEL_SERVICE_NAME', 'hoxbox-api');
      const otelEndpoint = this.configService.get<string>('OTEL_EXPORTER_OTLP_ENDPOINT', 'http://localhost:4318/v1/traces');
      const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');

      this.sdk = new NodeSDK({
        resource: new Resource({
          [SEMRESATTRS_SERVICE_NAME]: serviceName,
          [SEMRESATTRS_SERVICE_VERSION]: this.configService.get<string>('APP_VERSION', '1.0.0'),
          'deployment.environment': nodeEnv,
        }),
        spanProcessor: new BatchSpanProcessor(
          nodeEnv === 'production'
            ? new OTLPTraceExporter({ url: otelEndpoint })
            : new ConsoleSpanExporter()
        ),
        instrumentations: [
          new HttpInstrumentation(),
          new ExpressInstrumentation(),
        ],
      });

      this.sdk.start();
      this.logger.log('OpenTelemetry tracing initialized');
    } catch (error) {
      this.logger.warn('Failed to initialize OpenTelemetry tracing', error);
    }
  }

  async onModuleDestroy() {
    if (this.sdk) {
      try {
        await this.sdk.shutdown();
        this.logger.log('OpenTelemetry SDK shut down');
      } catch (error) {
        this.logger.warn('Failed to shut down OpenTelemetry SDK', error);
      }
    }
  }

  /**
   * Express middleware for request tracing
   */
  tracingMiddleware(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - start;
      this.logger.log(JSON.stringify({
        type: 'http_request',
        method: req.method,
        path: req.path,
        status: res.statusCode,
        duration_ms: duration,
        timestamp: new Date().toISOString(),
      }));
    });

    next();
  }
}
