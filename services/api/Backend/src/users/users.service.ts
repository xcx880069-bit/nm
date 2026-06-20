import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  private capLimit(limit: number): number {
    return Math.min(Math.max(1, limit), 100);
  }

  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        watchHistory: {
          orderBy: { lastWatchedAt: 'desc' },
          take: 10,
          include: { series: true, episode: true },
        },
        watchlist: {
          include: { series: true },
        },
        likes: {
          include: { series: true },
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, ...sanitized } = user;
    return sanitized;
  }

  async updateProfile(
    userId: string,
    data: { username?: string; avatar?: string; phone?: string },
  ) {
    // Check username uniqueness if being updated
    if (data.username) {
      const existing = await this.prisma.user.findFirst({
        where: { username: data.username, id: { not: userId } },
      });
      if (existing) {
        throw new ConflictException('Username already taken');
      }
    }

    // Check phone uniqueness if being updated
    if (data.phone) {
      const existing = await this.prisma.user.findFirst({
        where: { phone: data.phone, id: { not: userId } },
      });
      if (existing) {
        throw new ConflictException('Phone number already in use');
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
    });

    const { password, ...sanitized } = user;
    return sanitized;
  }

  async getWatchHistory(userId: string, page = 1, limit = 20) {
    const cappedLimit = this.capLimit(limit);
    const skip = (page - 1) * cappedLimit;

    const [items, total] = await Promise.all([
      this.prisma.watchHistory.findMany({
        where: { userId },
        include: { series: true, episode: true },
        orderBy: { lastWatchedAt: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.watchHistory.count({ where: { userId } }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async getWatchlist(userId: string) {
    return this.prisma.watchlist.findMany({
      where: { userId },
      include: { series: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addToWatchlist(userId: string, seriesId: string) {
    return this.prisma.watchlist.create({
      data: { userId, seriesId },
      include: { series: true },
    });
  }

  async removeFromWatchlist(userId: string, seriesId: string) {
    await this.prisma.watchlist.delete({
      where: { userId_seriesId: { userId, seriesId } },
    });
    return { message: 'Removed from watchlist' };
  }

  async getLikes(userId: string) {
    return this.prisma.like.findMany({
      where: { userId },
      include: { series: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async likeSeries(userId: string, seriesId: string) {
    const existing = await this.prisma.like.findUnique({
      where: { userId_seriesId: { userId, seriesId } },
    });

    if (existing) {
      await this.prisma.like.delete({
        where: { userId_seriesId: { userId, seriesId } },
      });
      return { liked: false };
    }

    await this.prisma.like.create({
      data: { userId, seriesId },
    });

    return { liked: true };
  }

  async getNotifications(userId: string, page = 1, limit = 50) {
    const cappedLimit = this.capLimit(limit);
    const skip = (page - 1) * cappedLimit;

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async markNotificationsRead(userId: string, notificationIds?: string[]) {
    await this.prisma.notification.updateMany({
      where: {
        userId,
        ...(notificationIds ? { id: { in: notificationIds } } : {}),
      },
      data: { isRead: true },
    });

    return { message: 'Notifications marked as read' };
  }

  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.$transaction([
      this.prisma.watchHistory.deleteMany({ where: { userId } }),
      this.prisma.watchlist.deleteMany({ where: { userId } }),
      this.prisma.like.deleteMany({ where: { userId } }),
      this.prisma.notification.deleteMany({ where: { userId } }),
      this.prisma.transaction.deleteMany({ where: { userId } }),
      this.prisma.user.delete({ where: { id: userId } }),
    ]);

    return { message: 'Account deleted successfully' };
  }

  async getUserStats(userId: string) {
    const [watchedCount, savedCount, likedCount, totalCoins] = await Promise.all([
      this.prisma.watchHistory.count({ where: { userId } }),
      this.prisma.watchlist.count({ where: { userId } }),
      this.prisma.like.count({ where: { userId } }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { coins: true },
      }),
    ]);

    return {
      watched: watchedCount,
      saved: savedCount,
      liked: likedCount,
      completed: 0,
      coins: totalCoins?.coins ?? 0,
    };
  }
}
