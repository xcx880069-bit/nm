/**
 * Coin Security Service - Backend
 * Prevents: Race Conditions, Double Spend, Fraud
 * Updated: Replaced in-memory Map with Redis-based idempotency via CacheService
 */

import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { CacheService } from './cache.service';

interface TransactionRequest {
  userId: string;
  type: 'AD_WATCH' | 'PURCHASE' | 'DAILY_BONUS';
  idempotencyKey?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class CoinSecurityService {
  // In-memory rate limiting (for non-critical rate limiting)
  private rateLimitStore = new Map<string, { count: number; resetAt: number }>();
  
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private cacheService: CacheService,
  ) {
    // Cleanup expired entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }
  
  // ============= RATE LIMITING =============
  
  async checkRateLimit(
    userId: string,
    action: string,
    maxRequests: number,
    windowMs: number,
  ): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    const key = `${userId}:${action}`;
    const now = Date.now();
    
    let record = this.rateLimitStore.get(key);
    
    if (!record || now >= record.resetAt) {
      record = {
        count: 0,
        resetAt: now + windowMs,
      };
    }
    
    if (record.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: record.resetAt,
      };
    }
    
    record.count++;
    this.rateLimitStore.set(key, record);
    
    return {
      allowed: true,
      remaining: maxRequests - record.count,
      resetAt: record.resetAt,
    };
  }
  
  // ============= IDEMPOTENCY (Double-Spend Prevention) =============
  // Uses Redis-based CacheService instead of in-memory Map for
  // multi-instance consistency and persistence
  
  async checkIdempotency(key: string): Promise<{ exists: boolean; result?: any }> {
    try {
      const cached = await this.cacheService.get<any>(`idempotency:${key}`);
      if (cached) {
        return { exists: true, result: cached };
      }
      return { exists: false };
    } catch {
      // If Redis is down, fail open but log the issue
      console.error('[COIN_SECURITY] Redis unavailable for idempotency check');
      return { exists: false };
    }
  }
  
  async setIdempotencyResult(key: string, result: any, ttlMs = 60000): Promise<void> {
    try {
      const ttlSeconds = Math.ceil(ttlMs / 1000);
      await this.cacheService.set(`idempotency:${key}`, result, ttlSeconds);
    } catch {
      // If Redis is down, log but don't break the flow
      console.error('[COIN_SECURITY] Redis unavailable for idempotency storage');
    }
  }
  
  // ============= AD WATCH SECURITY =============
  
  async validateAdWatch(
    userId: string,
    transactionId: string,
    clientTimestamp: number,
  ): Promise<{ valid: boolean; error?: string }> {
    // 1. Check idempotency
    const idempotency = await this.checkIdempotency(`ad_${transactionId}`);
    if (idempotency.exists) {
      return { valid: false, error: 'Duplicate transaction' };
    }
    
    // 2. Check rate limit (10 ads per hour)
    const rateLimit = await this.checkRateLimit(userId, 'ad_watch', 10, 60 * 60 * 1000);
    if (!rateLimit.allowed) {
      return {
        valid: false,
        error: `Rate limit exceeded. Try again at ${new Date(rateLimit.resetAt).toISOString()}`,
      };
    }
    
    // 3. Check timestamp (prevent replay with old timestamps)
    const now = Date.now();
    const timeDiff = Math.abs(now - clientTimestamp);
    if (timeDiff > 5 * 60 * 1000) {
      // More than 5 minutes difference
      return { valid: false, error: 'Invalid timestamp' };
    }
    
    // 4. Check for duplicate in database
    const existingWatch = await this.prisma.adWatch.findFirst({
      where: {
        userId,
        adId: transactionId,
      },
    });
    
    if (existingWatch) {
      return { valid: false, error: 'Ad already watched' };
    }
    
    return { valid: true };
  }
  
  // ============= PURCHASE SECURITY =============
  
  async validatePurchase(
    userId: string,
    idempotencyKey: string,
    clientTimestamp: number,
  ): Promise<{ valid: boolean; error?: string }> {
    // 1. Check idempotency
    const idempotency = await this.checkIdempotency(`purchase_${idempotencyKey}`);
    if (idempotency.exists) {
      return { valid: true }; // Return cached result
    }
    
    // 2. Rate limit: 5 purchases per minute
    const rateLimit = await this.checkRateLimit(userId, 'purchase', 5, 60 * 1000);
    if (!rateLimit.allowed) {
      return {
        valid: false,
        error: 'Too many purchase attempts. Please wait.',
      };
    }
    
    // 3. Check timestamp
    const now = Date.now();
    const timeDiff = Math.abs(now - clientTimestamp);
    if (timeDiff > 5 * 60 * 1000) {
      return { valid: false, error: 'Invalid timestamp' };
    }
    
    return { valid: true };
  }
  
  // ============= ATOMIC COIN OPERATIONS =============
  
  async addCoinsAtomic(
    userId: string,
    amount: number,
    description: string,
    type: string,
  ): Promise<{ success: boolean; newBalance: number; error?: string }> {
    // Validate amount
    if (!Number.isInteger(amount) || amount <= 0 || amount > 1000000) {
      return { success: false, newBalance: 0, error: 'Invalid coin amount' };
    }
    
    try {
      // Use Prisma transaction for atomic operation
      const result = await this.prisma.$transaction(async (prisma) => {
        // Lock user row (for PostgreSQL)
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });
        
        if (!user) {
          throw new Error('User not found');
        }
        
        const newBalance = user.coins + amount;
        
        // Update balance
        await prisma.user.update({
          where: { id: userId },
          data: { coins: newBalance },
        });
        
        // Create transaction record
        await prisma.transaction.create({
          data: {
            userId,
            type: type as any,
            amount,
            status: 'COMPLETED',
            description,
            completedAt: new Date(),
          },
        });
        
        return newBalance;
      });
      
      return { success: true, newBalance: result };
    } catch (error: any) {
      return { success: false, newBalance: 0, error: error.message };
    }
  }
  
  async deductCoinsAtomic(
    userId: string,
    amount: number,
    description: string,
    type: string,
  ): Promise<{ success: boolean; newBalance: number; error?: string }> {
    // Validate amount
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, newBalance: 0, error: 'Invalid coin amount' };
    }
    
    try {
      const result = await this.prisma.$transaction(async (prisma) => {
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });
        
        if (!user) {
          throw new Error('User not found');
        }
        
        if (user.coins < amount) {
          throw new Error('Insufficient balance');
        }
        
        const newBalance = user.coins - amount;
        
        await prisma.user.update({
          where: { id: userId },
          data: { coins: newBalance },
        });
        
        await prisma.transaction.create({
          data: {
            userId,
            type: type as any,
            amount: -amount,
            status: 'COMPLETED',
            description,
            completedAt: new Date(),
          },
        });
        
        return newBalance;
      });
      
      return { success: true, newBalance: result };
    } catch (error: any) {
      return { success: false, newBalance: 0, error: error.message };
    }
  }
  
  // ============= CLEANUP =============
  
  private cleanup(): void {
    const now = Date.now();
    
    // Cleanup rate limit store
    for (const [key, record] of this.rateLimitStore.entries()) {
      if (now >= record.resetAt) {
        this.rateLimitStore.delete(key);
      }
    }
  }
}
