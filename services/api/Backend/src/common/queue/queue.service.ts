/**
 * HOXBOX - BullMQ Queue System
 * Async job processing for heavy operations
 * Converted to proper NestJS service with lifecycle hooks
 */

import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, Job } from 'bullmq';
import Redis from 'ioredis';

// Queue Names
export const QUEUE_NAMES = {
  EMAIL: 'email-queue',
  PAYMENT: 'payment-queue',
  VIDEO_PROCESSING: 'video-processing-queue',
  ANALYTICS: 'analytics-queue',
  NOTIFICATIONS: 'notifications-queue',
  AUDIT_LOG: 'audit-log-queue',
} as const;

// Queue Types
export interface EmailJob {
  to: string;
  subject: string;
  template: string;
  data?: Record<string, unknown>;
}

export interface PaymentJob {
  userId: string;
  packageId: string;
  receipt: string;
  amount: number;
}

export interface VideoProcessingJob {
  videoId: string;
  userId: string;
  quality: '720p' | '1080p' | '4k';
}

export interface AnalyticsJob {
  event: string;
  userId?: string;
  data: Record<string, unknown>;
  timestamp: number;
}

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private connection: Redis;
  private workers: Worker[] = [];

  private emailQueue: Queue<EmailJob>;
  private paymentQueue: Queue<PaymentJob>;
  private videoProcessingQueue: Queue<VideoProcessingJob>;
  private analyticsQueue: Queue<AnalyticsJob>;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    try {
      this.connection = new Redis(
        this.configService.get<string>('REDIS_URL', 'redis://localhost:6379'),
      );

      // Initialize queues
      this.emailQueue = new Queue<EmailJob>(QUEUE_NAMES.EMAIL, { connection: this.connection });
      this.paymentQueue = new Queue<PaymentJob>(QUEUE_NAMES.PAYMENT, { connection: this.connection });
      this.videoProcessingQueue = new Queue<VideoProcessingJob>(QUEUE_NAMES.VIDEO_PROCESSING, { connection: this.connection });
      this.analyticsQueue = new Queue<AnalyticsJob>(QUEUE_NAMES.ANALYTICS, { connection: this.connection });

      // Setup workers
      this.setupWorkers();

      this.logger.log('Queue service initialized');
    } catch (error) {
      this.logger.warn('Failed to initialize queue service', error);
    }
  }

  async onModuleDestroy() {
    try {
      // Close all workers
      for (const worker of this.workers) {
        await worker.close();
      }

      // Close all queues
      await Promise.all([
        this.emailQueue?.close(),
        this.paymentQueue?.close(),
        this.videoProcessingQueue?.close(),
        this.analyticsQueue?.close(),
      ]);

      // Close Redis connection
      if (this.connection) {
        await this.connection.quit();
      }

      this.logger.log('Queue service shut down');
    } catch (error) {
      this.logger.warn('Failed to shut down queue service', error);
    }
  }

  private setupWorkers() {
    // Email Worker
    const emailWorker = new Worker<EmailJob>(
      QUEUE_NAMES.EMAIL,
      async (job: Job<EmailJob>) => {
        this.logger.log(`Processing email job ${job.id}`);
        // Email sending logic here
        // await sendEmail(job.data);
      },
      { connection: this.connection, concurrency: 5 },
    );

    // Payment Worker
    const paymentWorker = new Worker<PaymentJob>(
      QUEUE_NAMES.PAYMENT,
      async (job: Job<PaymentJob>) => {
        this.logger.log(`Processing payment job ${job.id}`);
        // Payment processing logic
        // await processPayment(job.data);
      },
      { connection: this.connection, concurrency: 2 },
    );

    // Video Processing Worker
    const videoWorker = new Worker<VideoProcessingJob>(
      QUEUE_NAMES.VIDEO_PROCESSING,
      async (job: Job<VideoProcessingJob>) => {
        this.logger.log(`Processing video job ${job.id}`);
        // Video transcoding logic
      },
      { connection: this.connection, concurrency: 1 },
    );

    // Analytics Worker
    const analyticsWorker = new Worker<AnalyticsJob>(
      QUEUE_NAMES.ANALYTICS,
      async (job: Job<AnalyticsJob>) => {
        this.logger.log(`Processing analytics job ${job.id}`);
        // Analytics aggregation logic
      },
      { connection: this.connection, concurrency: 10 },
    );

    this.workers = [emailWorker, paymentWorker, videoWorker, analyticsWorker];

    // Event handlers
    for (const worker of this.workers) {
      worker.on('completed', (job) => {
        this.logger.log(`Job ${job.id} completed`);
      });

      worker.on('failed', (job, err) => {
        this.logger.error(`Job ${job?.id} failed:`, err);
      });
    }
  }

  // Queue Helper Functions
  async addEmailJob(data: EmailJob, options?: { delay?: number; priority?: number }) {
    if (!this.emailQueue) return;
    return this.emailQueue.add('send-email', data, {
      delay: options?.delay,
      priority: options?.priority,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });
  }

  async addPaymentJob(data: PaymentJob) {
    if (!this.paymentQueue) return;
    return this.paymentQueue.add('process-payment', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 1000,
    });
  }

  async addVideoJob(data: VideoProcessingJob) {
    if (!this.videoProcessingQueue) return;
    return this.videoProcessingQueue.add('process-video', data, {
      attempts: 2,
      removeOnComplete: 50,
      removeOnFail: 100,
    });
  }

  async addAnalyticsJob(data: AnalyticsJob) {
    if (!this.analyticsQueue) return;
    return this.analyticsQueue.add('track-event', data, {
      attempts: 1,
      removeOnComplete: true,
      removeOnFail: false,
    });
  }

  // Health Check
  async checkQueueHealth() {
    const queues = [this.emailQueue, this.paymentQueue, this.videoProcessingQueue, this.analyticsQueue].filter(Boolean);
    const health: Record<string, unknown> = {};

    for (const queue of queues) {
      const [waiting, active, completed, failed] = await Promise.all([
        queue.getWaitingCount(),
        queue.getActiveCount(),
        queue.getCompletedCount(),
        queue.getFailedCount(),
      ]);

      health[queue.name] = { waiting, active, completed, failed };
    }

    return health;
  }
}
