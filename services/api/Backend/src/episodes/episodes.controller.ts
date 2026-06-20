import { Controller, Get, Post, Param, Query, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EpisodesService } from './episodes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateProgressDto } from './dto/update-progress.dto';

@ApiTags('episodes')
@Controller('episodes')
export class EpisodesController {
  constructor(private episodesService: EpisodesService) {}

  @Get('series/:seriesId')
  @ApiOperation({ summary: 'Get episodes for a series' })
  async getEpisodesForSeries(
    @Param('seriesId') seriesId: string,
    @Query('season') season?: number,
  ) {
    return this.episodesService.getEpisodesForSeries(seriesId, season);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get episode details' })
  async getEpisode(@Param('id') id: string, @Req() req: any) {
    return this.episodesService.getEpisode(id, req.user?.id);
  }

  @Get(':id/stream')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get stream URL for episode' })
  async getStreamUrl(@Param('id') id: string, @Req() req: any) {
    return this.episodesService.getStreamUrl(id, req.user.id);
  }

  @Post(':id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update watch progress' })
  async updateProgress(@Param('id') id: string, @Body() dto: UpdateProgressDto, @Req() req: any) {
    return this.episodesService.updateWatchProgress(req.user.id, id, dto.progress);
  }

  @Post(':id/unlock')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unlock premium episode' })
  async unlockEpisode(@Param('id') id: string, @Req() req: any) {
    return this.episodesService.unlockEpisode(req.user.id, id);
  }

  @Get(':id/video')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get video URL (alias for stream)' })
  async getVideoUrl(@Param('id') id: string, @Req() req: any) {
    return this.episodesService.getStreamUrl(id, req.user.id);
  }

  @Post(':id/unlock/coins')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unlock with coins (alias)' })
  async unlockWithCoins(@Param('id') id: string, @Req() req: any) {
    return this.episodesService.unlockEpisode(req.user.id, id);
  }

  @Post(':id/watch')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Record watch progress (alias)' })
  async recordWatch(
    @Param('id') id: string,
    @Body() body: { positionMs?: number },
    @Req() req: any,
  ) {
    const progress = body.positionMs ? Math.min(100, Math.round(body.positionMs / 1000)) : 0;
    return this.episodesService.updateWatchProgress(req.user.id, id, progress);
  }
}
