/**
 * Auth Security Service
 * Prevents: JWT Manipulation, Token Reuse, Session Hijacking
 */

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { CacheService } from './cache.service';

interface TokenPayload {
  sub: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
  jti: string; // Unique token ID
}

@Injectable()
export class AuthSecurityService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
    private cacheService: CacheService,
  ) {}

  // ============= TOKEN VALIDATION =============

  async validateToken(token: string): Promise<{
    valid: boolean;
    payload?: TokenPayload;
    error?: string;
  }> {
    try {
      // 1. Verify JWT signature
      const payload = await this.jwtService.verifyAsync<TokenPayload>(token);

      // 2. Check if token is revoked
      if (await this.isTokenRevoked(payload.jti)) {
        return { valid: false, error: 'Token has been revoked' };
      }

      // 3. Check if token exists in store
      const tokenRecord = await this.getToken(`token:${payload.jti}`);
      if (!tokenRecord) {
        // Token not found in store - might be forged
        return { valid: false, error: 'Invalid token' };
      }

      // 4. Check expiration
      if (Date.now() >= tokenRecord.expiresAt) {
        return { valid: false, error: 'Token expired' };
      }

      // 5. Verify user still exists and is active
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { isActive: true, isVerified: true },
      });

      if (!user || !user.isActive) {
        return { valid: false, error: 'User account disabled' };
      }

      // 6. Check if user changed password after token issued
      const tokenIssuedAt = payload.iat * 1000;
      const passwordChanged = await this.wasPasswordChangedAfter(
        payload.sub,
        new Date(tokenIssuedAt),
      );

      if (passwordChanged) {
        // Invalidate all existing tokens for this user
        await this.invalidateAllUserTokens(payload.sub);
        return { valid: false, error: 'Password changed, please login again' };
      }

      return { valid: true, payload };
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        return { valid: false, error: 'Token expired' };
      }
      if (error.name === 'JsonWebTokenError') {
        return { valid: false, error: 'Invalid token signature' };
      }
      return { valid: false, error: 'Token validation failed' };
    }
  }

  // ============= TOKEN GENERATION =============

  async generateTokens(
    userId: string,
    email: string,
    role: string = 'user',
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const jti = this.generateJTI();
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = this.configService.get<number>('JWT_EXPIRES_IN', 3600); // 1 hour default

    // Generate access token
    const accessToken = await this.jwtService.signAsync(
      {
        sub: userId,
        email,
        role,
        jti,
        type: 'access',
      },
      {
        expiresIn,
      },
    );

    // Generate refresh token
    const refreshJti = this.generateJTI();
    const refreshExpiresIn = 7 * 24 * 60 * 60; // 7 days
    const refreshToken = await this.jwtService.signAsync(
      {
        sub: userId,
        jti: refreshJti,
        type: 'refresh',
      },
      {
        expiresIn: refreshExpiresIn,
      },
    );

    // Store tokens
    const accessExpiry = Date.now() + expiresIn * 1000;
    const refreshExpiry = Date.now() + refreshExpiresIn * 1000;

    await this.storeToken(`token:${jti}`, { userId, expiresAt: accessExpiry });
    await this.storeToken(`token:${refreshJti}`, { userId, expiresAt: refreshExpiry });

    // Also store in database for persistence
    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt: new Date(refreshExpiry),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  // ============= TOKEN REVOCATION =============

  async revokeToken(jti: string): Promise<boolean> {
    await this.cacheService.set(`revoked:${jti}`, '1', 86400);

    // Also revoke in database
    await this.prisma.refreshToken.updateMany({
      where: { token: { contains: jti } },
      data: { revokedAt: new Date() },
    });

    return true;
  }

  async isTokenRevoked(jti: string): Promise<boolean> {
    return !!(await this.cacheService.get(`revoked:${jti}`));
  }

  async invalidateAllUserTokens(userId: string): Promise<void> {
    // Find all tokens for this user
    const tokens = await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null },
    });

    // Add to revoked cache
    for (const token of tokens) {
      await this.cacheService.set(`revoked:${token.token}`, '1', 86400);
    }

    // Bulk update in database
    await this.prisma.refreshToken.updateMany({
      where: { userId },
      data: { revokedAt: new Date() },
    });
  }

  // ============= LOGIN SECURITY =============

  async recordLoginAttempt(
    email: string,
    success: boolean,
    ipAddress?: string,
  ): Promise<{
    blocked: boolean;
    attemptsRemaining: number;
  }> {
    const maxAttempts = 5;
    const windowMs = 15 * 60 * 1000; // 15 minutes
    const windowStart = new Date(Date.now() - windowMs);

    // Count recent failed attempts for this email
    const recentAttempts = await this.prisma.loginAttempt.findMany({
      where: {
        email,
        success: false,
        createdAt: { gte: windowStart },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Record this attempt
    await this.prisma.loginAttempt.create({
      data: {
        email,
        ipAddress: ipAddress || 'unknown',
        success,
        reason: success ? undefined : 'Invalid credentials',
      },
    });

    if (success) {
      return { blocked: false, attemptsRemaining: maxAttempts };
    }

    const failedCount = recentAttempts.length + 1; // +1 for current attempt
    if (failedCount >= maxAttempts) {
      return { blocked: true, attemptsRemaining: 0 };
    }

    return { blocked: false, attemptsRemaining: maxAttempts - failedCount };
  }

  // ============= PASSWORD CHANGE =============

  async recordPasswordChange(userId: string): Promise<void> {
    // Store timestamp of password change
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordChangedAt: new Date() },
    });

    // Invalidate all existing tokens
    await this.invalidateAllUserTokens(userId);
  }

  private async wasPasswordChangedAfter(userId: string, date: Date): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordChangedAt: true },
    });

    if (!user?.passwordChangedAt) {
      return false;
    }

    return user.passwordChangedAt > date;
  }

  // ============= HELPERS =============

  private generateJTI(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 16)}`;
  }

  private async storeToken(
    key: string,
    tokenData: { userId: string; expiresAt: number },
  ): Promise<void> {
    await this.cacheService.set(key, tokenData, 86400);
  }

  private async getToken(key: string): Promise<{ userId: string; expiresAt: number } | null> {
    const data = await this.cacheService.get<{ userId: string; expiresAt: number }>(key);
    return data;
  }
}
