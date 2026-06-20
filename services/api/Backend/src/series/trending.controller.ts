import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SeriesService } from './series.service';

@ApiTags('trending')
@Controller('trending')
export class TrendingController {
  constructor(private seriesService: SeriesService) {}

  @Get()
  @ApiOperation({ summary: 'Get trending series' })
  async getTrending(@Query('limit') _limit?: number) {
    return this.seriesService.getTrending();
  }

  @Get('category/:categoryId')
  @ApiOperation({ summary: 'Get trending by category' })
  async getTrendingByCategory(
    @Param('categoryId') categoryId: string,
    @Query('limit') limit?: number,
  ) {
    return this.seriesService.getByCategory(categoryId, 1, limit || 3);
  }
}
