import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SeriesModule } from './series/series.module';
import { EpisodesModule } from './episodes/episodes.module';
import { CoinsModule } from './coins/coins.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FraudDetectionModule } from './fraud-detection/fraud-detection.module';
import { CommonModule } from './common/common.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 30,
      },
    ]),
    CommonModule,
    AuthModule,
    UsersModule,
    SeriesModule,
    EpisodesModule,
    CoinsModule,
    NotificationsModule,
    FraudDetectionModule,
    HealthModule,
  ],
})
export class AppModule {}
