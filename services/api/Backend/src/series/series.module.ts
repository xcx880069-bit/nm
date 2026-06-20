import { Module } from '@nestjs/common';
import { SeriesController } from './series.controller';
import { TrendingController } from './trending.controller';
import { CategoriesController } from './categories.controller';
import { SearchController } from './search.controller';
import { BannersController } from './banners.controller';
import { SeriesService } from './series.service';
import { EpisodesModule } from '../episodes/episodes.module';

@Module({
  imports: [EpisodesModule],
  controllers: [
    SeriesController,
    TrendingController,
    CategoriesController,
    SearchController,
    BannersController,
  ],
  providers: [SeriesService],
  exports: [SeriesService],
})
export class SeriesModule {}
