import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EpisodesService {
  constructor(private prisma: PrismaService) {}

  async getEpisodesForSeries(seriesId: string, season?: number) {
    const episodes = await this.prisma.episode.findMany({
      where: {
        seriesId,
        deletedAt: null,
        ...(season && { seasonNumber: season }),
      },
      orderBy: [{ seasonNumber: 'asc' }, { episodeNumber: 'asc' }],
    });

    return episodes;
  }

  async getEpisode(episodeId: string, userId?: string) {
    const episode = await this.prisma.episode.findUnique({
      where: { id: episodeId },
      include: {
        series: {
          select: { id: true, title: true, isPremium: true },
        },
      },
    });

    if (!episode) {
      throw new NotFoundException('Episode not found');
    }

    // Check if episode is premium and user has unlocked it
    if (episode.isPremium && userId) {
      const unlockRecord = await this.prisma.unlockRecord.findFirst({
        where: { userId, episodeId },
      });

      if (!unlockRecord) {
        return {
          ...episode,
          streamUrl: null,
          hlsUrl: null,
          downloadUrl: null,
          isUnlocked: false,
        };
      }
    }

    return {
      ...episode,
      isUnlocked: !episode.isPremium,
    };
  }

  async getStreamUrl(episodeId: string, userId: string) {
    const episode = await this.prisma.episode.findUnique({
      where: { id: episodeId },
      include: { series: true },
    });

    if (!episode) {
      throw new NotFoundException('Episode not found');
    }

    // Check if premium and not unlocked
    if (episode.isPremium) {
      const unlockRecord = await this.prisma.unlockRecord.findFirst({
        where: { userId, episodeId },
      });

      if (!unlockRecord) {
        throw new ForbiddenException('Episode not unlocked');
      }
    }

    // Return the stream URL (would normally verify CDN URL)
    return {
      streamUrl: episode.streamUrl,
      hlsUrl: episode.hlsUrl,
      duration: episode.duration,
    };
  }

  async updateWatchProgress(userId: string, episodeId: string, progress: number) {
    return this.prisma.$transaction(async (tx) => {
      const episode = await tx.episode.findUnique({
        where: { id: episodeId },
      });

      if (!episode) {
        throw new NotFoundException('Episode not found');
      }

      const status = episode.duration && progress >= episode.duration * 0.9
        ? 'COMPLETED'
        : 'IN_PROGRESS';

      const history = await tx.watchHistory.upsert({
        where: {
          userId_episodeId: { userId, episodeId },
        },
        create: {
          userId,
          seriesId: episode.seriesId,
          episodeId,
          progress,
          duration: episode.duration,
          status,
        },
        update: {
          progress,
          status,
          lastWatchedAt: new Date(),
        },
      });

      // Award coins for completing episode (first time)
      if (status === 'COMPLETED') {
        const existing = await tx.watchHistory.findFirst({
          where: { userId, episodeId, status: 'COMPLETED', id: { not: history.id } },
        });
        if (!existing) {
          await tx.user.update({ where: { id: userId }, data: { coins: { increment: 10 } } });
          await tx.transaction.create({
            data: { userId, type: 'AD_WATCH', amount: 10, description: `Completed episode bonus` },
          });
        }
      }

      return { success: true, status };
    });
  }

  async unlockEpisode(userId: string, episodeId: string) {
    const episode = await this.prisma.episode.findUnique({
      where: { id: episodeId },
    });

    if (!episode) {
      throw new NotFoundException('Episode not found');
    }

    if (!episode.isPremium) {
      return { success: true, message: 'Episode is free' };
    }

    // Check if already unlocked
    const existing = await this.prisma.unlockRecord.findFirst({
      where: { userId, episodeId },
    });

    if (existing) {
      return { success: true, message: 'Episode already unlocked' };
    }

    // Check user balance
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.coins < episode.unlockCost) {
      throw new ForbiddenException('Insufficient coins');
    }

    // Deduct coins and create unlock record
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { coins: { decrement: episode.unlockCost } },
      }),
      this.prisma.unlockRecord.create({
        data: {
          userId,
          episodeId,
          method: 'PURCHASE',
          coinsSpent: episode.unlockCost,
        },
      }),
      this.prisma.transaction.create({
        data: {
          userId,
          type: 'EPISODE_UNLOCK',
          amount: -episode.unlockCost,
          status: 'COMPLETED',
          description: `Unlocked episode ${episode.episodeNumber}`,
          metadata: { episodeId },
        },
      }),
    ]);

    return { success: true, message: 'Episode unlocked' };
  }
}
