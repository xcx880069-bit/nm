import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { FraudDetectionService } from '../fraud-detection/fraud-detection.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    otp: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    session: {
      create: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-token'),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      switch (key) {
        case 'JWT_SECRET':
          return 'test-secret';
        case 'JWT_REFRESH_SECRET':
          return 'test-refresh-secret';
        default:
          return undefined;
      }
    }),
  };

  const mockFraudDetection = {
    checkVpn: jest.fn().mockResolvedValue({ isVpn: false, isProxy: false }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: FraudDetectionService, useValue: mockFraudDetection },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const registerDto = {
      email: 'test@example.com',
      username: 'testuser',
      password: 'StrongPass123!',
    };

    it('should throw ConflictException if user already exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: '1', email: 'test@example.com' });

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });

    it('should hash password with bcrypt salt rounds 12', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
      mockPrisma.user.create.mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'USER',
      });
      mockPrisma.user.findUnique.mockResolvedValue({ role: 'USER' });
      mockPrisma.refreshToken.create.mockResolvedValue({});

      await service.register(registerDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('StrongPass123!', 12);
    });

    it('should return user data with tokens on success', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
      mockPrisma.user.create.mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        username: 'testuser',
        role: 'USER',
        password: 'hashed_password',
      });
      mockPrisma.user.findUnique.mockResolvedValue({ role: 'USER' });
      mockPrisma.refreshToken.create.mockResolvedValue({});

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
      expect(result.user).not.toHaveProperty('password');
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'test@example.com',
      password: 'StrongPass123!',
    };

    it('should throw UnauthorizedException for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto, '127.0.0.1')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        password: 'hashed_password',
        isActive: true,
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(loginDto, '127.0.0.1')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for deactivated account', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        password: 'hashed_password',
        isActive: false,
      });

      await expect(service.login(loginDto, '127.0.0.1')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when VPN detected', async () => {
      mockFraudDetection.checkVpn.mockResolvedValueOnce({ isVpn: true, isProxy: false });

      await expect(service.login(loginDto, '1.2.3.4')).rejects.toThrow(UnauthorizedException);
    });

    it('should return tokens for valid credentials', async () => {
      mockPrisma.user.findUnique
        .mockResolvedValueOnce({
          id: '1',
          email: 'test@example.com',
          password: 'hashed_password',
          isActive: true,
          role: 'USER',
        })
        .mockResolvedValue({ role: 'USER' });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.session.create.mockResolvedValue({});
      mockPrisma.refreshToken.create.mockResolvedValue({});

      const result = await service.login(loginDto, '127.0.0.1');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
    });
  });

  describe('verifyOtp', () => {
    it('should throw BadRequestException for invalid OTP', async () => {
      mockPrisma.otp.findFirst.mockResolvedValue(null);

      await expect(service.verifyOtp('test@example.com', '000000')).rejects.toThrow();
    });

    it('should throw BadRequestException for expired OTP', async () => {
      mockPrisma.otp.findFirst.mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        code: '123456',
        expiresAt: new Date(Date.now() - 1000),
        attempts: 0,
        verified: false,
      });

      await expect(service.verifyOtp('test@example.com', '123456')).rejects.toThrow();
    });
  });
});
