import { Test, TestingModule } from '@nestjs/testing';
import { CoinsService } from './coins.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotImplementedException, BadRequestException, NotFoundException } from '@nestjs/common';

describe('CoinsService', () => {
  let service: CoinsService;

  const mockTx = {
    coinBonus: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
    transaction: {
      create: jest.fn(),
    },
    adWatch: {
      count: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    transaction: {
      findMany: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CoinsService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    service = module.get<CoinsService>(CoinsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getBalance', () => {
    it('should return user coin balance', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ coins: 500 });

      const result = await service.getBalance('1');

      expect(result.balance).toBe(500);
    });

    it('should throw NotFoundException for missing user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getBalance('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getTransactionHistory', () => {
    it('should return paginated transactions', async () => {
      mockPrisma.transaction.findMany.mockResolvedValue([{ id: '1', amount: 50 }]);
      mockPrisma.transaction.count.mockResolvedValue(1);

      const result = await service.getTransactionHistory('1', 1, 20);

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should cap limit at 100', async () => {
      mockPrisma.transaction.findMany.mockResolvedValue([]);
      mockPrisma.transaction.count.mockResolvedValue(0);

      const result = await service.getTransactionHistory('1', 1, 500);

      expect(result.limit).toBe(100);
    });
  });

  describe('claimDailyBonus', () => {
    it('should grant 50 coins for first daily claim', async () => {
      mockTx.coinBonus.findUnique.mockResolvedValue(null);
      mockTx.coinBonus.upsert.mockResolvedValue({ streak: 1, totalEarned: 50 });
      mockTx.user.update.mockResolvedValue({ coins: 150 });
      mockTx.transaction.create.mockResolvedValue({});

      const result = await service.claimDailyBonus('1');

      expect(result.coins).toBe(50);
      expect(result.newBalance).toBe(150);
    });

    it('should reject if already claimed today', async () => {
      const today = new Date();
      today.setHours(12, 0, 0, 0);
      mockTx.coinBonus.findUnique.mockResolvedValue({
        userId: '1',
        lastClaimedAt: today,
      });

      await expect(service.claimDailyBonus('1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('watchAd', () => {
    it('should grant 10 coins per ad watch', async () => {
      mockTx.adWatch.count.mockResolvedValue(0);
      mockTx.adWatch.create.mockResolvedValue({});
      mockTx.user.update.mockResolvedValue({ coins: 110 });
      mockTx.transaction.create.mockResolvedValue({});

      const result = await service.watchAd('1');

      expect(result.coins).toBe(10);
      expect(result.remainingAds).toBe(9);
    });

    it('should reject if hourly ad limit exceeded (10/hour)', async () => {
      mockTx.adWatch.count.mockResolvedValue(10);

      await expect(service.watchAd('1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('purchaseCoins', () => {
    it('should throw NotImplementedException without paymentIntentId', async () => {
      await expect(service.purchaseCoins('1', 'starter')).rejects.toThrow(NotImplementedException);
    });

    it('should throw NotImplementedException with paymentIntentId (not integrated)', async () => {
      await expect(service.purchaseCoins('1', 'starter', 'pi_123')).rejects.toThrow(
        NotImplementedException,
      );
    });

    it('should throw NotFoundException for unknown package', async () => {
      await expect(service.purchaseCoins('1', 'nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getCoinPackages', () => {
    it('should return available coin packages', async () => {
      const packages = await service.getCoinPackages();

      expect(packages).toHaveLength(4);
      expect(packages[0]).toHaveProperty('id', 'starter');
      expect(packages[0]).toHaveProperty('coins', 1000);
      expect(packages[0]).toHaveProperty('price', 0.99);
    });
  });
});
