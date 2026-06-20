import { IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateProgressDto {
  @ApiProperty({ example: 120, description: 'Progress in seconds' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(86400) // max 24 hours in seconds
  progress: number;
}
