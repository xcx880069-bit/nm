import {
  Injectable,
  BadRequestException,
  NotFoundException,
  NotImplementedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CoinsService {
  constructor(private prisma: PrismaService) {}

  async getBalance(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { coins: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return { balance: user.coins };
  }

  async getTransactionHistory(userId: string, page = 1, limit = 50) {
    const cappedLimit = Math.min(Math.max(1, limit), 100);
    const skip = (page - 1) * cappedLimit;

    const [items, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.transaction.count({ where: { userId } }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async claimDailyBonus(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const bonus = await tx.coinBonus.findUnique({ where: { userId } });
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (bonus?.lastClaimedAt && new Date(bonus.lastClaimedAt) >= today) {
        throw new BadRequestException('تم المطالبة بال مكافأة اليومية بالفعل');
      }
      const COINS_PER_CLAIM = 50;
      const [updatedBonus, updatedUser] = await Promise.all([
        tx.coinBonus.upsert({
          where: { userId },
          create: { userId, totalEarned: COINS_PER_CLAIM, streak: 1, lastClaimedAt: new Date() },
          update: {
            totalEarned: { increment: COINS_PER_CLAIM },
            streak: { increment: 1 },
            lastClaimedAt: new Date(),
          },
        }),
        tx.user.update({ where: { id: userId }, data: { coins: { increment: COINS_PER_CLAIM } } }),
      ]);
      await tx.transaction.create({
        data: {
          userId,
          type: 'DAILY_BONUS',
          amount: COINS_PER_CLAIM,
          description: 'Daily login bonus',
        },
      });
      return {
        coins: COINS_PER_CLAIM,
        newBalance: updatedUser.coins,
        streakDays: updatedBonus.streak,
      };
    });
  }

  async watchAd(userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentWatches = await tx.adWatch.count({
        where: { userId, watchedAt: { gte: oneHourAgo } },
      });
      if (recentWatches >= 10) {
        throw new BadRequestException('تم الوصول إلى الحد الأقصى لمشاهدة الإعلانات');
      }
      await tx.adWatch.create({
        data: { userId, adId: `ad_${Date.now()}`, coinsEarned: 10 },
      });
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { coins: { increment: 10 } },
      });
      await tx.transaction.create({
        data: {
          userId,
          type: 'AD_WATCH',
          amount: 10,
          description: 'Watched advertisement',
        },
      });
      return {
        coins: 10,
        newBalance: updatedUser.coins,
        remainingAds: 10 - recentWatches - 1,
      };
    });
  }

  async purchaseCoins(userId: string, packageId: string, paymentIntentId?: string) {
    // Package pricing (would normally be from database)
    const packages: Record<string, { coins: number; price: number }> = {
      starter: { coins: 1000, price: 0.99 },
      basic: { coins: 5000, price: 3.99 },
      premium: { coins: 10000, price: 6.99 },
      ultimate: { coins: 25000, price: 14.99 },
    };

    const pkg = packages[packageId];
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    // TODO: Integrate with payment provider (Stripe, PayPal, etc.)
    // CRITICAL: Without a valid paymentIntent, we must NOT give free coins.
    // This is a security issue - coins should only be added after payment confirmation.
    if (!paymentIntentId) {
      throw new NotImplementedException(
        'Payment integration not yet implemented. A valid paymentIntentId is required to purchase coins.',
      );
    }

    // When payment integration is complete, verify the paymentIntentId with the
    // payment provider before proceeding. Example:
    // const payment = await stripe.paymentIntents.retrieve(paymentIntentId);
    // if (payment.status !== 'succeeded') throw new BadRequestException('Payment not completed');

    throw new NotImplementedException(
      'Payment integration not yet implemented. Cannot process coin purchases without payment verification.',
    );
  }

  async getCoinPackages() {
    return [
      { id: 'starter', coins: 1000, price: 0.99, bonus: 0 },
      { id: 'basic', coins: 5000, price: 3.99, bonus: 0 },
      { id: 'premium', coins: 10000, price: 6.99, bonus: 0 },
      { id: 'ultimate', coins: 25000, price: 14.99, bonus: 0 },
    ];
  }
}
