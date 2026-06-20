import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PurchaseCoinsDto {
  @ApiProperty({ example: 'starter', description: 'Coin package ID' })
  @IsString()
  packageId: string;

  @ApiPropertyOptional({
    example: 'pi_3abc123',
    description: 'Payment intent ID from payment provider',
  })
  @IsOptional()
  @IsString()
  paymentIntentId?: string;

  @ApiPropertyOptional({ example: 'receipt_base64', description: 'Payment receipt' })
  @IsOptional()
  @IsString()
  receipt?: string;

  @ApiPropertyOptional({ example: 'idem_abc123', description: 'Idempotency key for deduplication' })
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
