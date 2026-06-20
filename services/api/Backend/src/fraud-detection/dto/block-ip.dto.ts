import { IsString, IsOptional, IsNumber, Min, Max, IsIP, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BlockIpDto {
  @ApiProperty({ example: '192.168.1.1', description: 'IP address to block' })
  @IsIP(undefined, { message: 'Must be a valid IPv4 or IPv6 address' })
  ipAddress: string;

  @ApiProperty({ example: 'Suspicious activity detected', description: 'Reason for blocking' })
  @IsString()
  @MaxLength(500)
  reason: string;

  @ApiPropertyOptional({ example: 24, description: 'Duration in hours (null = permanent)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(8760) // max 1 year
  durationHours?: number;
}
