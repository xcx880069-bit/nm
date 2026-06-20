import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      delete: jest.fn(),
    },
    watchHistory: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    like: {
      findMany: jest.fn(),
    },
    watchlist: {
      findMany: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
    notification: {
      findMany: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      const user = { id: '1', email: 'test@example.com', username: 'testuser' };
      mockPrisma.user.findUnique.mockResolvedValue(user);

      const result = await service.findById('1');

      expect(result).toEqual(user);
    });

    it('should throw NotFoundException when user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateProfile', () => {
    it('should update user profile', async () => {
      const updated = { id: '1', username: 'newname', email: 'test@example.com' };
      mockPrisma.user.update.mockResolvedValue(updated);

      const result = await service.updateProfile('1', { username: 'newname' });

      expect(result.username).toBe('newname');
    });
  });

  describe('getWatchHistory', () => {
    it('should return paginated watch history', async () => {
      mockPrisma.watchHistory.findMany.mockResolvedValue([
        { id: '1', episodeId: 'e1', progress: 100 },
      ]);
      mockPrisma.watchHistory.count.mockResolvedValue(1);

      const result = await service.getWatchHistory('1', 1, 20);

      expect(result.items).toHaveLength(1);
    });
  });
});
