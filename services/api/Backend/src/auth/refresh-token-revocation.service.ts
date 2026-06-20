/**
 * HOXBOX - Refresh Token Revocation Service
 * Enterprise-grade token management with revocation support
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../common/services/cache.service';

@Injectable()
export class TokenRevocationService {
  constructor(
    private prisma: PrismaService,
    private cacheService: CacheService,
  ) {}
  
  /**
   * Revoke a specific refresh token (single logout)
   */
  async revokeRefreshToken(jti: string): Promise<void> {
    // Add to Redis blacklist with TTL matching token expiry (7 days)
    await this.cacheService.set(`revoked:${jti}`, '1', 604800);
    
    // Also store in database for audit
    await this.prisma.revokedToken.create({
      data: {
        token: jti,
        reason: 'User logout',
        expiresAt: new Date(Date.now() + 604800000), // 7 days
      },
    });
  }
  
  /**
   * Revoke ALL refresh tokens for a user (force logout everywhere)
   */
  async revokeAllUserTokens(userId: string): Promise<void> {
    // Get all active tokens for user
    const tokens = await this.prisma.userToken.findMany({
      where: { userId, isRevoked: false },
    });
    
    // Revoke each token
    const revokePromises = tokens.map(token => 
      this.revokeRefreshToken(token.token)
    );
    
    await Promise.all(revokePromises);
    
    // Mark all user tokens as revoked in DB
    await this.prisma.userToken.updateMany({
      where: { userId },
      data: { 
        isRevoked: true, 
        revokedAt: new Date() 
      },
    });
    
    // Store user in global revocation list
    await this.cacheService.set(
      `user_revoked:${userId}`,
      Date.now().toString(),
      86400, // 24 hours - prevents new token generation
    );
  }
  
  /**
   * Check if token is revoked
   */
  async isTokenRevoked(jti: string): Promise<boolean> {
    // Check Redis first (fast)
    const revoked = await this.cacheService.get(`revoked:${jti}`);
    if (revoked) {
      return true;
    }
    
    // Check database as fallback
    const dbRevoked = await this.prisma.revokedToken.findUnique({
      where: { token: jti },
    });
    
    if (dbRevoked) {
      // Check if expired
      if (dbRevoked.expiresAt < new Date()) {
        return false; // Revocation expired
      }
      return true;
    }
    
    return false;
  }
  
  /**
   * Check if user has any revoked tokens
   */
  async hasUserRevokedTokens(userId: string): Promise<boolean> {
    const revoked = await this.cacheService.get(`user_revoked:${userId}`);
    return !!revoked;
  }
  
  /**
   * Rotate refresh tokens ( revoke old, issue new )
   */
  async rotateRefreshToken(
    userId: string,
    oldJti: string
  ): Promise<{ success: boolean; newToken?: string }> {
    // Verify old token is not already revoked
    if (await this.isTokenRevoked(oldJti)) {
      return { success: false };
    }
    
    // Revoke old token
    await this.revokeRefreshToken(oldJti);
    
    // Generate new refresh token
    const newToken = crypto.randomUUID();
    const newExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    
    // Store new token
    await this.prisma.userToken.create({
      data: {
        userId,
        token: newToken,
        type: 'refresh',
        expiresAt: newExpiry,
      },
    });
    
    return { success: true, newToken };
  }
  
  /**
   * Get active sessions for a user
   */
  async getActiveSessions(userId: string): Promise<unknown[]> {
    const tokens = await this.prisma.userToken.findMany({
      where: { 
        userId, 
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      select: {
        token: true,
        type: true,
        createdAt: true,
        expiresAt: true,
        deviceInfo: true,
        ipAddress: true,
      },
    });
    
    return tokens;
  }
  
  /**
   * Revoke session by token
   */
  async revokeSession(userId: string, token: string): Promise<boolean> {
    const tokenRecord = await this.prisma.userToken.findFirst({
      where: { userId, token },
    });
    
    if (!tokenRecord) {
      return false;
    }
    
    await this.revokeRefreshToken(token);
    return true;
  }
  
  /**
   * Cleanup expired revocations
   */
  async cleanupExpiredRevocations(): Promise<number> {
    const result = await this.prisma.revokedToken.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    
    return result.count;
  }
  
  /**
   * Add token family tracking (prevents token reuse attacks)
   */
  async markTokenFamily(userId: string, familyId: string): Promise<void> {
    await this.cacheService.set(
      `token_family:${familyId}`,
      userId,
      86400 * 30, // 30 days
    );
  }
  
  /**
   * Check if token family is compromised
   */
  async isTokenFamilyCompromised(familyId: string): Promise<boolean> {
    const compromised = await this.cacheService.get(`family_compromised:${familyId}`);
    return !!compromised;
  }
  
  /**
   * Mark token family as compromised (triggered by suspicious activity)
   */
  async markFamilyCompromised(familyId: string): Promise<void> {
    await this.cacheService.set(
      `family_compromised:${familyId}`,
      Date.now().toString(),
    );
  }
}
