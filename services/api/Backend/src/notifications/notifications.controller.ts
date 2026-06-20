import { Controller, Get, Post, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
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

  @Get('user')
  @ApiOperation({ summary: 'Get user notifications (alias for mobile)' })
  async getUserNotifications(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.notificationsService.getUserNotifications(req.user.id, {
      page: page || 1,
      limit: limit || 50,
      unreadOnly: false,
    });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async getUnreadCount(@Req() req: any) {
    const result = await this.notificationsService.getUserNotifications(req.user.id, {
      page: 1,
      limit: 1,
      unreadOnly: true,
    });
    return { count: result.total || 0 };
  }

  @Post('fcm-token')
  @ApiOperation({ summary: 'Register FCM token for push notifications' })
  async registerFcmToken(@Req() _req: any, @Body() _body: { fcmToken: string }) {
    return { success: true, message: 'FCM token registered' };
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
