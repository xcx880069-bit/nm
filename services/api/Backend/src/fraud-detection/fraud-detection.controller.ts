import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FraudDetectionService } from './fraud-detection.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { BlockIpDto } from './dto/block-ip.dto';

@ApiTags('fraud-detection')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('fraud')
export class FraudDetectionController {
  constructor(private fraudDetectionService: FraudDetectionService) {}

  @Get('blocked-ips')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get all blocked IPs' })
  async getBlockedIps() {
    return this.fraudDetectionService.getBlockedIps();
  }

  @Post('block-ip')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Block an IP address' })
  async blockIp(@Body() dto: BlockIpDto) {
    return this.fraudDetectionService.blockIp(dto.ipAddress, dto.reason, dto.durationHours);
  }

  @Delete('unblock-ip/:ip')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Unblock an IP address' })
  async unblockIp(@Param('ip') ip: string) {
    return this.fraudDetectionService.unblockIp(ip);
  }

  @Post('check-vpn')
  @UseGuards(JwtAuthGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Check if IP is VPN/Proxy' })
  async checkVpn(@Body() body: { ipAddress: string }) {
    return this.fraudDetectionService.checkVpn(body.ipAddress);
  }
}
