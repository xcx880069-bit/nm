import { Controller, Get, Post, Query, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CoinsService } from './coins.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PurchaseCoinsDto } from './dto/purchase-coins.dto';

@ApiTags('coins')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('coins')
export class CoinsController {
  constructor(private coinsService: CoinsService) {}

  @Get('balance')
  @ApiOperation({ summary: 'Get coin balance' })
  async getBalance(@Req() req: any) {
    return this.coinsService.getBalance(req.user.id);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get transaction history' })
  async getHistory(@Req() req: any, @Query('page') page?: number, @Query('limit') limit?: number) {
    return this.coinsService.getTransactionHistory(req.user.id, page || 1, limit || 50);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get transaction history (alias for mobile)' })
  async getTransactions(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.coinsService.getTransactionHistory(req.user.id, page || 1, limit || 50);
  }

  @Get('packages')
  @ApiOperation({ summary: 'Get available coin packages' })
  async getPackages() {
    return this.coinsService.getCoinPackages();
  }

  @Post('daily-bonus')
  @ApiOperation({ summary: 'Claim daily bonus' })
  async claimDailyBonus(@Req() req: any) {
    return this.coinsService.claimDailyBonus(req.user.id);
  }

  @Post('watch-ad')
  @ApiOperation({ summary: 'Watch ad to earn coins' })
  async watchAd(@Req() req: any) {
    return this.coinsService.watchAd(req.user.id);
  }

  @Post('purchase')
  @ApiOperation({ summary: 'Purchase coin package' })
  async purchase(@Req() req: any, @Body() dto: PurchaseCoinsDto) {
    return this.coinsService.purchaseCoins(req.user.id, dto.packageId, dto.paymentIntentId);
  }
}
