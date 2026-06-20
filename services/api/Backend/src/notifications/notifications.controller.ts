import { Controller, Get, Post, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  async getNotifications(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('unread') unread?: string,
  ) {
    try {
      return await this.notificationsService.getUserNotifications(req.user.id, {
        page: page || 1,
        limit: limit || 50,
        unreadOnly: unread === 'true',
      });
    } catch (error) {
      throw error;
    }
  }

  @Post(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(@Req() req: any, @Param('id') id: string) {
    try {
      await this.notificationsService.markAsRead(req.user.id, id);
      return { success: true };
    } catch (error) {
      throw error;
    }
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllAsRead(@Req() req: any) {
    try {
      await this.notificationsService.markAllAsRead(req.user.id);
      return { success: true };
    } catch (error) {
      throw error;
    }
  }
}
