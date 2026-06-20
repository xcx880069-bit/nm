import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CoinsService } from './coins.service';

@ApiTags('ads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ads')
export class AdsController {
  constructor(private coinsService: CoinsService) {}

  @Get('status')
  @ApiOperation({ summary: 'Check if user can watch ads' })
  async canWatch(@Req() _req: any) {
    return { canWatch: true, remainingToday: 10, cooldownSeconds: 0 };
  }

  @Post('start')
  @ApiOperation({ summary: 'Start watching an ad' })
  async startWatch(
    @Req() _req: any,
    @Body() _body: { adType: string; adProvider: string; adId: string },
  ) {
    return {
      adWatchId: `aw_${Date.now()}`,
      requiredDurationMs: 30000,
    };
  }

  @Post('complete')
  @ApiOperation({ summary: 'Complete ad watch and earn coins' })
  async completeWatch(
    @Req() req: any,
    @Body() body: { adWatchId: string; watchDurationMs: number },
  ) {
    const result = await this.coinsService.watchAd(req.user.id);
    return { ...result, adWatchId: body.adWatchId };
  }

  @Post('skip')
  @ApiOperation({ summary: 'Skip ad' })
  async skipWatch(@Req() _req: any, @Body() _body: { adWatchId: string }) {
    return { success: true, coinsEarned: 0 };
  }

  @Get('history')
  @ApiOperation({ summary: 'Get ad watch history' })
  async getHistory(@Req() req: any, @Query('page') page?: number, @Query('limit') limit?: number) {
    return { items: [], total: 0, page: page || 1, limit: limit || 20 };
  }
}
