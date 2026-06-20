import { Module } from '@nestjs/common';
import { CoinsController } from './coins.controller';
import { AdsController } from './ads.controller';
import { CoinsService } from './coins.service';

@Module({
  controllers: [CoinsController, AdsController],
  providers: [CoinsService],
  exports: [CoinsService],
})
export class CoinsModule {}
