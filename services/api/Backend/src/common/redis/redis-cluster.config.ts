/**
 * HOXBOX - Redis Cluster Configuration
 * Production-grade Redis setup with clustering
 * Converted to proper NestJS service with lifecycle hooks
 */

import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis, { Cluster } from 'ioredis';

@Injectable()
export class RedisClusterService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisClusterService.name);
  private redis: Redis | Cluster;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const clusterNodes = this.configService.get<string>('REDIS_CLUSTER_NODES');
    const isCluster = !!clusterNodes;

    try {
      if (isCluster) {
        const nodes = JSON.parse(clusterNodes);
        this.redis = new Redis.Cluster(nodes, {
          enableReadyCheck: true,
          retryDelayOnFailover: 100,
          clusterRetryStrategy: (times: number) => (times > 3 ? null : Math.min(times * 100, 3000)),
          redisOptions: {
            password: this.configService.get<string>('REDIS_PASSWORD') || undefined,
            tls:
              this.configService.get<string>('NODE_ENV') === 'production'
                ? { rejectUnauthorized: true }
                : undefined,
            connectTimeout: 10000,
            commandTimeout: 5000,
          },
        });
      } else {
        this.redis = new Redis({
          host: this.configService.get<string>('REDIS_HOST', 'localhost'),
          port: this.configService.get<number>('REDIS_PORT', 6379),
          password: this.configService.get<string>('REDIS_PASSWORD') || undefined,
          maxRetriesPerRequest: 3,
          retryStrategy: (times) => (times > 3 ? null : Math.min(times * 100, 3000)),
          db: this.configService.get<number>('REDIS_DB', 0),
          keyPrefix: 'hoxbox:',
        });
      }

      this.redis.on('error', (err) => {
        this.logger.error('Redis connection error:', err);
      });

      this.redis.on('connect', () => {
        this.logger.log('Redis connected successfully');
      });

      this.logger.log(`Redis ${isCluster ? 'Cluster' : 'Standalone'} initialized`);
    } catch (error) {
      this.logger.warn('Failed to initialize Redis connection', error);
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      try {
        await this.redis.quit();
        this.logger.log('Redis connection closed');
      } catch (error) {
        this.logger.warn('Failed to close Redis connection', error);
      }
    }
  }

  getClient(): Redis | Cluster {
    return this.redis;
  }

  // Cache Config
  static readonly CACHE_CONFIG = {
    TTL: {
      user: 300,
      session: 1800,
      apiResponse: 60,
      vpnCache: 3600,
      rateLimit: 60,
    },
    KEYS: {
      user: (id: string) => `user:${id}`,
      session: (id: string) => `session:${id}`,
      vpnCheck: (ip: string) => `vpn:${ip}`,
      rateLimit: (key: string) => `ratelimit:${key}`,
      token: (jti: string) => `token:${jti}`,
    },
  };

  // Rate Limiting
  async isAllowed(key: string, limit: number, windowSeconds: number): Promise<boolean> {
    if (!this.redis) return true; // Fail open if Redis is not available
    const cacheKey = `ratelimit:${key}`;
    const current = await this.redis.incr(cacheKey);
    if (current === 1) await this.redis.expire(cacheKey, windowSeconds);
    return current <= limit;
  }
}
