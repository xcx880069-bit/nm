import {
  Controller,
  Get,
  Put,
  Patch,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@Req() req: any) {
    return this.usersService.findById(req.user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update profile' })
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(req.user.id, dto);
  }

  @Put('me')
  @ApiOperation({ summary: 'Update profile (PUT alias for mobile)' })
  async updateProfilePut(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(req.user.id, dto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Delete user account' })
  async deleteAccount(@Req() req: any) {
    return this.usersService.deleteAccount(req.user.id);
  }

  @Get('me/history')
  @ApiOperation({ summary: 'Get watch history (alias for mobile)' })
  async getWatchHistoryAlias(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.usersService.getWatchHistory(req.user.id, page || 1, limit || 20);
  }

  @Get('me/likes')
  @ApiOperation({ summary: 'Get likes (alias for mobile)' })
  async getLikesAlias(
    @Req() req: any,
    @Query('page') _page?: number,
    @Query('limit') _limit?: number,
  ) {
    return this.usersService.getLikes(req.user.id);
  }

  @Get('me/stats')
  @ApiOperation({ summary: 'Get user statistics' })
  async getStats(@Req() req: any) {
    return this.usersService.getUserStats(req.user.id);
  }

  @Get('watch-history')
  @ApiOperation({ summary: 'Get watch history' })
  async getWatchHistory(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.usersService.getWatchHistory(req.user.id, page || 1, limit || 20);
  }

  @Get('watchlist')
  @ApiOperation({ summary: 'Get watchlist' })
  async getWatchlist(@Req() req: any) {
    return this.usersService.getWatchlist(req.user.id);
  }

  @Post('watchlist/:seriesId')
  @ApiOperation({ summary: 'Add to watchlist' })
  async addToWatchlist(@Req() req: any, @Param('seriesId') seriesId: string) {
    return this.usersService.addToWatchlist(req.user.id, seriesId);
  }

  @Delete('watchlist/:seriesId')
  @ApiOperation({ summary: 'Remove from watchlist' })
  async removeFromWatchlist(@Req() req: any, @Param('seriesId') seriesId: string) {
    return this.usersService.removeFromWatchlist(req.user.id, seriesId);
  }

  @Get('likes')
  @ApiOperation({ summary: 'Get liked series' })
  async getLikes(@Req() req: any) {
    return this.usersService.getLikes(req.user.id);
  }

  @Post('likes/:seriesId')
  @ApiOperation({ summary: 'Like/unlike series' })
  async likeSeries(@Req() req: any, @Param('seriesId') seriesId: string) {
    return this.usersService.likeSeries(req.user.id, seriesId);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'Get notifications' })
  async getNotifications(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.usersService.getNotifications(req.user.id, page || 1, limit || 50);
  }

  @Post('notifications/read')
  @ApiOperation({ summary: 'Mark notifications as read' })
  async markNotificationsRead(@Req() req: any, @Body() body: { ids?: string[] }) {
    return this.usersService.markNotificationsRead(req.user.id, body.ids);
  }
}
