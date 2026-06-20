import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SeriesService } from './series.service';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private seriesService: SeriesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all categories' })
  async getAll() {
    return this.seriesService.getCategories();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get category by ID' })
  async getById(@Param('id') id: string) {
    const categories = await this.seriesService.getCategories();
    const category = Array.isArray(categories)
      ? categories.find((c: any) => c.id === id || c.slug === id)
      : null;
    return category || { id, name: id };
  }

  @Get(':id/series')
  @ApiOperation({ summary: 'Get series in category' })
  async getCategorySeries(
    @Param('id') id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.seriesService.getByCategory(id, page || 1, limit || 30);
  }
}
