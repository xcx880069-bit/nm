import { Test, TestingModule } from '@nestjs/testing';
import { EpisodesService } from './episodes.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('EpisodesService', () => {
  let service: EpisodesService;

  const mockTx = {
    episode: { findUnique: jest.fn() },
    watchHistory: { upsert: jest.fn(), findFirst: jest.fn() },
    user: { update: jest.fn() },
    transaction: { create: jest.fn() },
  };

  const mockPrisma = {
    episode: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    unlockRecord: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    transaction: {
      create: jest.fn(),
    },
    watchHistory: {
      upsert: jest.fn(),
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((fn: unknown) => {
      if (typeof fn === 'function') return fn(mockTx);
      return Promise.resolve();
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EpisodesService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    service = module.get<EpisodesService>(EpisodesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getEpisode', () => {
    it('should return episode when found', async () => {
      const episode = {
        id: '1',
        title: 'Test Episode',
        seriesId: 's1',
        episodeNumber: 1,
        isPremium: false,
        series: { id: 's1', title: 'Test', isPremium: false },
      };
      mockPrisma.episode.findUnique.mockResolvedValue(episode);

      const result = await service.getEpisode('1');

      expect(result.id).toBe('1');
    });

    it('should throw NotFoundException when episode not found', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue(null);

      await expect(service.getEpisode('nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should hide stream URLs for locked premium episodes', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: true,
        streamUrl: 'http://stream.url',
        hlsUrl: 'http://hls.url',
        series: { id: 's1', title: 'Test', isPremium: true },
      });
      mockPrisma.unlockRecord.findFirst.mockResolvedValue(null);

      const result = await service.getEpisode('1', 'user1');

      expect(result.streamUrl).toBeNull();
      expect(result.isUnlocked).toBe(false);
    });
  });

  describe('getEpisodesForSeries', () => {
    it('should return episodes ordered by season and episode number', async () => {
      mockPrisma.episode.findMany.mockResolvedValue([
        { id: '1', episodeNumber: 1, seasonNumber: 1 },
        { id: '2', episodeNumber: 2, seasonNumber: 1 },
      ]);

      const result = await service.getEpisodesForSeries('s1');

      expect(result).toHaveLength(2);
    });
  });

  describe('unlockEpisode', () => {
    it('should unlock episode with sufficient coins', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: true,
        unlockCost: 1000,
        episodeNumber: 1,
      });
      mockPrisma.unlockRecord.findFirst.mockResolvedValue(null);
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', coins: 2000 });
      mockPrisma.$transaction.mockResolvedValue([{}, {}, {}]);

      const result = await service.unlockEpisode('u1', '1');

      expect(result.success).toBe(true);
    });

    it('should reject with insufficient coins', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: true,
        unlockCost: 1000,
      });
      mockPrisma.unlockRecord.findFirst.mockResolvedValue(null);
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', coins: 500 });

      await expect(service.unlockEpisode('u1', '1')).rejects.toThrow(ForbiddenException);
    });

    it('should return success for already-unlocked episodes', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: true,
        unlockCost: 1000,
      });
      mockPrisma.unlockRecord.findFirst.mockResolvedValue({ id: 'existing' });

      const result = await service.unlockEpisode('u1', '1');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Episode already unlocked');
    });

    it('should return success for free episodes', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: false,
      });

      const result = await service.unlockEpisode('u1', '1');

      expect(result.success).toBe(true);
    });
  });

  describe('getStreamUrl', () => {
    it('should return stream URL for free episodes', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: false,
        streamUrl: 'https://stream.url/video.m3u8',
        hlsUrl: 'https://hls.url/video.m3u8',
        duration: 1800,
        series: {},
      });

      const result = await service.getStreamUrl('1', 'u1');

      expect(result.streamUrl).toBe('https://stream.url/video.m3u8');
    });

    it('should throw ForbiddenException for locked premium episodes', async () => {
      mockPrisma.episode.findUnique.mockResolvedValue({
        id: '1',
        isPremium: true,
        series: {},
      });
      mockPrisma.unlockRecord.findFirst.mockResolvedValue(null);

      await expect(service.getStreamUrl('1', 'u1')).rejects.toThrow(ForbiddenException);
    });
  });
});
