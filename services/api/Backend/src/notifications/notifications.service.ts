import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async getUserNotifications(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      unreadOnly?: boolean;
    },
  ) {
    const { page = 1, limit = 50, unreadOnly = false } = options;
    const cappedLimit = Math.min(Math.max(1, limit), 100);
    const skip = (page - 1) * cappedLimit;

    const where: any = { userId };
    if (unreadOnly) {
      where.isRead = false;
    }

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async createNotification(data: {
    userId: string;
    type: string;
    title: string;
    titleAr?: string;
    body: string;
    bodyAr?: string;
    data?: any;
  }) {
    return this.prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type as any,
        title: data.title,
        titleAr: data.titleAr,
        body: data.body,
        bodyAr: data.bodyAr,
        data: data.data,
      },
    });
  }

  async sendToUser(
    userId: string,
    notification: {
      type: string;
      title: string;
      titleAr?: string;
      body: string;
      bodyAr?: string;
      data?: any;
    },
  ) {
    const created = await this.createNotification({
      userId,
      ...notification,
    });

    // TODO: Send push notification via Firebase Cloud Messaging
    // For now, just store in database

    return created;
  }

  async broadcastToUsers(
    userIds: string[],
    notification: {
      type: string;
      title: string;
      titleAr?: string;
      body: string;
      bodyAr?: string;
      data?: any;
    },
  ) {
    const notifications = userIds.map((userId) => ({
      userId,
      type: notification.type as any,
      title: notification.title,
      titleAr: notification.titleAr,
      body: notification.body,
      bodyAr: notification.bodyAr,
      data: notification.data,
    }));

    return this.prisma.notification.createMany({
      data: notifications,
    });
  }

  async sendNewEpisodeNotification(userId: string, seriesTitle: string, episodeNumber: number) {
    return this.sendToUser(userId, {
      type: 'NEW_EPISODE',
      title: `New Episode Available!`,
      titleAr: `حلقة جديدة متاحة!`,
      body: `${seriesTitle} - Episode ${episodeNumber} is now available`,
      bodyAr: `${seriesTitle} - الحلقة ${episodeNumber} متاحة الآن`,
      data: { type: 'new_episode' },
    });
  }

  async sendCoinsNotification(userId: string, amount: number, reason: string) {
    return this.sendToUser(userId, {
      type: 'COINS_EARNED',
      title: `+${amount} Coins!`,
      titleAr: `+${amount} عملة!`,
      body: reason,
      bodyAr: reason,
      data: { amount, type: 'coins_earned' },
    });
  }
}
