import { Module, Global } from '@nestjs/common';
import { FraudDetectionController } from './fraud-detection.controller';
import { FraudDetectionService } from './fraud-detection.service';
import { VPNDetectorService } from './services/vpn-detector.service';

@Global()
@Module({
  controllers: [FraudDetectionController],
  providers: [FraudDetectionService, VPNDetectorService],
  exports: [FraudDetectionService],
})
export class FraudDetectionModule {}
