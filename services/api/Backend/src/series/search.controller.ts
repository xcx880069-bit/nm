import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SeriesService } from './series.service';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private seriesService: SeriesService) {}

  @Get()
  @ApiOperation({ summary: 'Search series and episodes' })
  async search(
    @Query('q') query: string,
    @Query('type') type?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.seriesService.search(query, page || 1, limit || 20);
  }

  @Get('autocomplete')
  @ApiOperation({ summary: 'Search autocomplete suggestions' })
  async autocomplete(@Query('q') query: string) {
    const results = await this.seriesService.search(query, 1, 5);
    const items = Array.isArray(results) ? results : (results as any).items || [];
    return items.map((item: any) => ({
      id: item.id,
      title: item.title,
      type: 'series',
    }));
  }
}
