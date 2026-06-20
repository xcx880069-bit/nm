import { Controller, Get, Post, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SeriesService } from './series.service';

@ApiTags('banners')
@Controller('banners')
export class BannersController {
  constructor(private seriesService: SeriesService) {}

  @Get('active')
  @ApiOperation({ summary: 'Get active banners' })
  async getActive() {
    const featured = await this.seriesService.getFeatured();
    const items = Array.isArray(featured) ? featured : (featured as any).items || [];
    return items.slice(0, 5).map((series: any, index: number) => ({
      id: series.id || `banner-${index}`,
      title: series.title,
      imageUrl: series.backdropUrl || series.posterUrl || series.thumbnail,
      seriesId: series.id,
      isActive: true,
    }));
  }

  @Post(':id/click')
  @ApiOperation({ summary: 'Record banner click' })
  async recordClick(@Param('id') _id: string) {
    return { success: true };
  }

  @Post(':id/view')
  @ApiOperation({ summary: 'Record banner view' })
  async recordView(@Param('id') _id: string) {
    return { success: true };
  }
}
