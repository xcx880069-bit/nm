import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: { sub: string; jti?: string }) {
    // Check if the token's JTI is in the RevokedToken table
    if (payload.jti) {
      const revokedToken = await this.prisma.revokedToken.findUnique({
        where: { token: payload.jti },
      });

      if (revokedToken) {
        throw new UnauthorizedException('Token has been revoked');
      }
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Check if password was changed after token was issued
    if (user.passwordChangedAt && payload.jti) {
      const tokenIssuedAt = new Date((payload as any).iat * 1000);
      if (user.passwordChangedAt > tokenIssuedAt) {
        throw new UnauthorizedException('Password changed, please login again');
      }
    }

    const { password, ...safeUser } = user;
    return safeUser;
  }
}
