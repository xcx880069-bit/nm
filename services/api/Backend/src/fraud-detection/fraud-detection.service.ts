import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VPNDetectorService } from './services/vpn-detector.service';

@Injectable()
export class FraudDetectionService {
  constructor(
    private prisma: PrismaService,
    private vpnDetector: VPNDetectorService,
  ) {}

  async checkVpn(ipAddress: string): Promise<{
    isVpn: boolean;
    isProxy: boolean;
    isTor: boolean;
    country?: string;
    riskScore?: number;
    detectionMethods?: string[];
  }> {
    // Check if IP is blocked
    const blocked = await this.prisma.blockedIp.findUnique({
      where: { ipAddress },
    });

    if (blocked) {
      const isExpired = blocked.expiresAt && blocked.expiresAt < new Date();
      if (!isExpired) {
        return { isVpn: true, isProxy: true, isTor: true, riskScore: 100 };
      }
    }

    // Check cached VPN detection
    const cached = await this.prisma.vpnDetection.findUnique({
      where: { ipAddress },
    });

    if (cached) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      if (cached.checkedAt > oneHourAgo) {
        return {
          isVpn: cached.isVpn,
          isProxy: cached.isProxy,
          isTor: cached.isTor,
          country: cached.country || undefined,
        };
      }
    }

    // ✅ REAL VPN DETECTION using VPNDetectorService
    const vpnResult = await this.vpnDetector.detectVPN(ipAddress);
    const result = {
      isVpn: vpnResult.isVpn,
      isProxy: vpnResult.isProxy,
      isTor: vpnResult.isTor,
      riskScore: vpnResult.riskScore,
      detectionMethods: vpnResult.detectionMethods,
    };

    // Cache the result
    await this.prisma.vpnDetection.upsert({
      where: { ipAddress },
      create: { ipAddress, ...result },
      update: { ...result, checkedAt: new Date() },
    });

    return result;
  }

  async checkRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
    const windowStart = new Date(Date.now() - windowMs);

    // Clean old entries
    await this.prisma.rateLimitEntry.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    const entry = await this.prisma.rateLimitEntry.findUnique({
      where: { key },
    });

    if (!entry) {
      await this.prisma.rateLimitEntry.create({
        data: {
          key,
          count: 1,
          expiresAt: new Date(Date.now() + windowMs),
        },
      });
      return true;
    }

    if (entry.count >= limit) {
      return false; // Rate limit exceeded
    }

    await this.prisma.rateLimitEntry.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    return true;
  }

  async checkSybil(userId: string): Promise<{ isSuspicious: boolean; reason?: string }> {
    // Get user's activity metrics
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            watchHistory: true,
            likes: true,
            transactions: true,
          },
        },
      },
    });

    if (!user) {
      return { isSuspicious: false };
    }

    // Check for suspicious patterns
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentActivity = await this.prisma.watchHistory.count({
      where: {
        userId,
        lastWatchedAt: { gte: oneHourAgo },
      },
    });

    // More than 20 episodes in 1 hour is suspicious
    if (recentActivity > 20) {
      return { isSuspicious: true, reason: 'Abnormal viewing speed' };
    }

    // Check transaction patterns
    const recentTransactions = await this.prisma.transaction.count({
      where: {
        userId,
        createdAt: { gte: oneHourAgo },
        type: 'DAILY_BONUS',
      },
    });

    // Multiple daily bonus claims in 1 hour
    if (recentTransactions > 1) {
      return { isSuspicious: true, reason: 'Multiple bonus claims detected' };
    }

    return { isSuspicious: false };
  }

  async detectTokenReuse(refreshToken: string): Promise<boolean> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });

    return !token || !!token.revokedAt;
  }

  async blockIp(ipAddress: string, reason: string, durationHours?: number) {
    const expiresAt = durationHours
      ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
      : null;

    return this.prisma.blockedIp.upsert({
      where: { ipAddress },
      create: { ipAddress, reason, expiresAt },
      update: { reason, expiresAt },
    });
  }

  async unblockIp(ipAddress: string) {
    return this.prisma.blockedIp.delete({
      where: { ipAddress },
    });
  }

  async getBlockedIps() {
    return this.prisma.blockedIp.findMany({
      where: {
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } },
        ],
      },
    });
  }
}
