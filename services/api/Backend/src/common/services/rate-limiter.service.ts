import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RateLimiterService {
  constructor(private prisma: PrismaService) {}

  async isRateLimited(key: string, limit: number, windowMs: number): Promise<boolean> {
    const windowStart = new Date(Date.now() - windowMs);

    // Clean expired entries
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
      return false; // Not rate limited
    }

    if (entry.count >= limit) {
      return true; // Rate limited
    }

    await this.prisma.rateLimitEntry.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    return false;
  }

  async resetLimit(key: string) {
    await this.prisma.rateLimitEntry
      .delete({
        where: { key },
      })
      .catch(() => {});
  }

  async getRemainingRequests(key: string, limit: number): Promise<number> {
    const entry = await this.prisma.rateLimitEntry.findUnique({
      where: { key },
    });

    if (!entry || entry.expiresAt < new Date()) {
      return limit;
    }

    return Math.max(0, limit - entry.count);
  }
}
