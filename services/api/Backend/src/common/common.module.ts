import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { RateLimiterService } from './services/rate-limiter.service';
import { CacheService } from './services/cache.service';
import { CoinSecurityService } from './services/coin-security.service';
import { AuthSecurityService } from './services/auth-security.service';
import { AuditLoggerService } from './audit/audit-logger.service';
import { SecurityAlertingService } from './monitoring/security-alerting.service';
import { PrismaService } from '../prisma/prisma.service';

@Global()
@Module({
  imports: [
    JwtModule.register({}), // Register empty - AuthModule will override with async config
  ],
  providers: [
    RateLimiterService,
    CacheService,
    PrismaService,
    CoinSecurityService,
    AuthSecurityService,
    AuditLoggerService,
    SecurityAlertingService,
  ],
  exports: [
    RateLimiterService,
    CacheService,
    PrismaService,
    CoinSecurityService,
    AuthSecurityService,
    AuditLoggerService,
    SecurityAlertingService,
  ],
})
export class CommonModule {}
