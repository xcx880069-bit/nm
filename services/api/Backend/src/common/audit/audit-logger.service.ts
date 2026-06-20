/**
 * HOXBOX - Audit Logging Service
 * Comprehensive audit trail for security and compliance
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export enum AuditEventType {
  // Authentication
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGOUT = 'LOGOUT',
  TOKEN_REFRESH = 'TOKEN_REFRESH',
  TOKEN_REVOKED = 'TOKEN_REVOKED',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  PASSWORD_RESET = 'PASSWORD_RESET',
  
  // Account
  ACCOUNT_CREATED = 'ACCOUNT_CREATED',
  ACCOUNT_DELETED = 'ACCOUNT_DELETED',
  ACCOUNT_UPDATED = 'ACCOUNT_UPDATED',
  
  // Payments
  COINS_PURCHASED = 'COINS_PURCHASED',
  COINS_EARNED = 'COINS_EARNED',
  COINS_SPENT = 'COINS_SPENT',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  RECEIPT_VALIDATED = 'RECEIPT_VALIDATED',
  
  // Security Events
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
  VPN_DETECTED = 'VPN_DETECTED',
  ROOT_DETECTED = 'ROOT_DETECTED',
  EMULATOR_DETECTED = 'EMULATOR_DETECTED',
  FRIDA_DETECTED = 'FRIDA_DETECTED',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  BRUTE_FORCE_DETECTED = 'BRUTE_FORCE_DETECTED',
  
  // Admin Actions
  ADMIN_LOGIN = 'ADMIN_LOGIN',
  ADMIN_ACTION = 'ADMIN_ACTION',
  USER_BANNED = 'USER_BANNED',
  USER_UNBANNED = 'USER_UNBANNED',
}

export interface AuditContext {
  userId?: string;
  ipAddress: string;
  userAgent?: string;
  sessionId?: string;
  requestId?: string;
}

export interface AuditLogEntry {
  event: AuditEventType;
  context: AuditContext;
  metadata?: Record<string, unknown>;
  timestamp?: Date;
}

@Injectable()
export class AuditLoggerService {
  constructor(private prisma: PrismaService) {}

  async log(entry: AuditLogEntry): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          action: entry.event,
          userId: entry.context.userId,
          ipAddress: entry.context.ipAddress,
          userAgent: entry.context.userAgent,
          resource: entry.context.sessionId || entry.context.requestId,
          details: entry.metadata ? JSON.stringify(entry.metadata) : undefined,
        },
      });
    } catch {
      // Audit logging should never break the application
      console.error('[AUDIT] Failed to write to database, logging to console');
    }
  }

  async getLogsByUser(userId: string, limit = 100): Promise<unknown[]> {
    return this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getSecurityEvents(startDate: Date, endDate: Date): Promise<unknown[]> {
    const securityEvents = [
      AuditEventType.SUSPICIOUS_ACTIVITY,
      AuditEventType.VPN_DETECTED,
      AuditEventType.ROOT_DETECTED,
      AuditEventType.FRIDA_DETECTED,
      AuditEventType.RATE_LIMIT_EXCEEDED,
      AuditEventType.BRUTE_FORCE_DETECTED,
    ];

    return this.prisma.auditLog.findMany({
      where: {
        action: { in: securityEvents },
        createdAt: { gte: startDate, lte: endDate },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getFailedLogins(startDate: Date, endDate: Date): Promise<unknown[]> {
    return this.prisma.auditLog.findMany({
      where: {
        action: AuditEventType.LOGIN_FAILED,
        createdAt: { gte: startDate, lte: endDate },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
