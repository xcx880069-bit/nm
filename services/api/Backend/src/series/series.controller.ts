import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SeriesService } from './series.service';

@ApiTags('series')
@Controller('series')
export class SeriesController {
  constructor(private seriesService: SeriesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all series with filters' })
  @ApiResponse({ status: 200 })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('featured') featured?: string,
    @Query('sortBy') sortBy?: string,
  ) {
    return this.seriesService.findAll({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      category,
      search,
      featured: featured !== undefined ? featured === 'true' : undefined,
      sortBy,
    });
  }

  @Get('featured')
  @ApiOperation({ summary: 'Get featured series' })
  async getFeatured() {
    return this.seriesService.getFeatured();
  }

  @Get('trending')
  @ApiOperation({ summary: 'Get trending series' })
  async getTrending() {
    return this.seriesService.getTrending();
  }

  @Get('search')
  @ApiOperation({ summary: 'Search series' })
  async search(
    @Query('q') query: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.seriesService.search(query, page || 1, limit || 20);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all categories' })
  async getCategories() {
    return this.seriesService.getCategories();
  }

  @Get('category/:slug')
  @ApiOperation({ summary: 'Get series by category' })
  async getByCategory(
    @Param('slug') slug: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.seriesService.getByCategory(slug, page || 1, limit || 20);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get series by ID' })
  async findById(@Param('id') id: string) {
    return this.seriesService.findById(id);
  }
}
