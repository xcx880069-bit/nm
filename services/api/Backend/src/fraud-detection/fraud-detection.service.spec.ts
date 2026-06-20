import { Test, TestingModule } from '@nestjs/testing';
import { FraudDetectionService } from './fraud-detection.service';
import { PrismaService } from '../prisma/prisma.service';
import { VPNDetectorService } from './services/vpn-detector.service';

describe('FraudDetectionService', () => {
  let service: FraudDetectionService;

  const mockPrisma = {
    blockedIp: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
    },
    vpnDetection: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    watchHistory: {
      count: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    transaction: {
      count: jest.fn(),
    },
    rateLimitEntry: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  const mockVpnDetector = {
    detectVPN: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FraudDetectionService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: VPNDetectorService, useValue: mockVpnDetector },
      ],
    }).compile();

    service = module.get<FraudDetectionService>(FraudDetectionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('checkVpn', () => {
    it('should return blocked for blocked IPs', async () => {
      mockPrisma.blockedIp.findUnique.mockResolvedValue({
        ipAddress: '1.2.3.4',
        expiresAt: new Date(Date.now() + 86400000),
      });

      const result = await service.checkVpn('1.2.3.4');

      expect(result.isVpn).toBe(true);
      expect(result.riskScore).toBe(100);
    });

    it('should return cached VPN result when fresh', async () => {
      mockPrisma.blockedIp.findUnique.mockResolvedValue(null);
      mockPrisma.vpnDetection.findUnique.mockResolvedValue({
        ipAddress: '1.2.3.4',
        isVpn: false,
        isProxy: false,
        isTor: false,
        country: 'US',
        checkedAt: new Date(),
      });

      const result = await service.checkVpn('1.2.3.4');

      expect(result.isVpn).toBe(false);
      expect(mockVpnDetector.detectVPN).not.toHaveBeenCalled();
    });

    it('should detect VPN via external detector and cache', async () => {
      mockPrisma.blockedIp.findUnique.mockResolvedValue(null);
      mockPrisma.vpnDetection.findUnique.mockResolvedValue(null);
      mockVpnDetector.detectVPN.mockResolvedValue({
        isVpn: true,
        isProxy: false,
        isTor: false,
        riskScore: 80,
        detectionMethods: ['EXTERNAL_API_VPN'],
      });
      mockPrisma.vpnDetection.upsert.mockResolvedValue({});

      const result = await service.checkVpn('1.2.3.4');

      expect(result.isVpn).toBe(true);
      expect(result.riskScore).toBe(80);
      expect(mockPrisma.vpnDetection.upsert).toHaveBeenCalled();
    });
  });

  describe('checkSybil', () => {
    it('should flag user watching >20 episodes per hour', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user1',
        _count: { watchHistory: 25, likes: 0, transactions: 0 },
      });
      mockPrisma.watchHistory.count.mockResolvedValue(25);
      mockPrisma.transaction.count.mockResolvedValue(0);

      const result = await service.checkSybil('user1');

      expect(result.isSuspicious).toBe(true);
    });

    it('should not flag normal watch behavior', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user1',
        _count: { watchHistory: 5, likes: 0, transactions: 0 },
      });
      mockPrisma.watchHistory.count.mockResolvedValue(5);
      mockPrisma.transaction.count.mockResolvedValue(0);

      const result = await service.checkSybil('user1');

      expect(result.isSuspicious).toBe(false);
    });
  });

  describe('checkRateLimit', () => {
    it('should allow first request', async () => {
      mockPrisma.rateLimitEntry.deleteMany.mockResolvedValue({});
      mockPrisma.rateLimitEntry.findUnique.mockResolvedValue(null);
      mockPrisma.rateLimitEntry.create.mockResolvedValue({});

      const result = await service.checkRateLimit('test-key', 10, 60000);

      expect(result).toBe(true);
    });

    it('should reject when rate limit exceeded', async () => {
      mockPrisma.rateLimitEntry.deleteMany.mockResolvedValue({});
      mockPrisma.rateLimitEntry.findUnique.mockResolvedValue({
        key: 'test-key',
        count: 10,
      });

      const result = await service.checkRateLimit('test-key', 10, 60000);

      expect(result).toBe(false);
    });
  });
});
