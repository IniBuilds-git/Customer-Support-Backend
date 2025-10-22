// auth/otp.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client'; // Fixed import
import * as crypto from 'crypto';
import { PrismaService } from 'prisma/prisma.service';

export enum OtpType {
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly OTP_LENGTH = 6;
  private readonly EMAIL_VERIFICATION_EXPIRY = 15 * 60 * 1000; // 15 minutes
  private readonly PASSWORD_RESET_EXPIRY = 30 * 60 * 1000; // 30 minutes
  private readonly MAX_ATTEMPTS = 5;

  constructor(private prisma: PrismaService) {}

  /**
   * Generate a random OTP code
   */
  private generateOtp(): string { // Renamed to match your usage
    const digits = '0123456789';
    let otp = '';

    for (let i = 0; i < this.OTP_LENGTH; i++) {
      const randomIndex = crypto.randomInt(0, digits.length);
      otp += digits[randomIndex];
    }

    return otp;
  }

  /**
   * Create email verification OTP
   */
  async createEmailVerificationOtp(
    userId: string,
    tx?: PrismaClient, // Optional transaction client
  ): Promise<string> {
    try {
      // Use transaction client if provided, otherwise use regular prisma client
      const prisma = tx || this.prisma;

      // Verify user exists first
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        this.logger.error(`User with ID ${userId} not found when creating OTP`);
        throw new Error(`User with ID ${userId} not found`);
      }

      // Delete any existing email verification OTPs for this user
      await prisma.otp.deleteMany({
        where: {
          userId,
          type: OtpType.EMAIL_VERIFICATION,
          used: false,
        },
      });

      const otpCode = this.generateOtp(); // Now this method exists
      const expiresAt = new Date(Date.now() + this.EMAIL_VERIFICATION_EXPIRY);

      await prisma.otp.create({
        data: {
          userId,
          code: otpCode,
          type: OtpType.EMAIL_VERIFICATION,
          expiresAt,
          attempts: 0,
          used: false,
        },
      });

      this.logger.log(`Email verification OTP created for user: ${userId}`);
      return otpCode;
    } catch (error) {
      this.logger.error(`Failed to create email verification OTP: ${error.message}`);
      throw error;
    }
  }

  /**
   * Create password reset OTP
   */
  async createPasswordResetOtp(
    userId: string,
    tx?: PrismaClient // Also add transaction support here
  ): Promise<string> {
    const prisma = tx || this.prisma;
    const otpCode = this.generateOtp(); // Use consistent method name
    const expiresAt = new Date(Date.now() + this.PASSWORD_RESET_EXPIRY);

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      this.logger.error(`User with ID ${userId} not found when creating password reset OTP`);
      throw new Error(`User with ID ${userId} not found`);
    }

    // Invalidate any existing password reset OTPs for this user
    await prisma.otp.updateMany({
      where: {
        userId,
        type: OtpType.PASSWORD_RESET,
        used: false,
      },
      data: {
        used: true,
      },
    });

    // Create new OTP
    await prisma.otp.create({
      data: {
        userId,
        code: otpCode,
        type: OtpType.PASSWORD_RESET,
        expiresAt,
        attempts: 0,
        used: false,
      },
    });

    this.logger.log(`Password reset OTP created for user: ${userId}`);
    return otpCode;
  }

  /**
   * Verify email verification OTP
   */
  async verifyEmailOtp(userId: string, code: string): Promise<boolean> {
    return this.verifyOtp(userId, code, OtpType.EMAIL_VERIFICATION);
  }

  /**
   * Verify password reset OTP
   */
  async verifyPasswordResetOtp(userId: string, code: string): Promise<boolean> {
    return this.verifyOtp(userId, code, OtpType.PASSWORD_RESET);
  }

  /**
   * Generic OTP verification
   */
  private async verifyOtp(
    userId: string,
    code: string,
    type: OtpType,
  ): Promise<boolean> {
    try {
      const otp = await this.prisma.otp.findFirst({
        where: {
          userId,
          code,
          type,
          used: false,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      if (!otp) {
        this.logger.warn(`Invalid OTP attempt for user: ${userId}`);
        return false;
      }

      // Check if OTP has expired
      if (new Date() > otp.expiresAt) {
        this.logger.warn(`Expired OTP attempt for user: ${userId}`);
        await this.prisma.otp.update({
          where: { id: otp.id },
          data: { used: true },
        });
        return false;
      }

      // Check if max attempts exceeded
      if (otp.attempts >= this.MAX_ATTEMPTS) {
        this.logger.warn(`Max attempts exceeded for OTP: ${otp.id}`);
        await this.prisma.otp.update({
          where: { id: otp.id },
          data: { used: true },
        });
        return false;
      }

      // Increment attempts
      await this.prisma.otp.update({
        where: { id: otp.id },
        data: { attempts: otp.attempts + 1 },
      });

      // Mark as used
      await this.prisma.otp.update({
        where: { id: otp.id },
        data: { used: true },
      });

      this.logger.log(`OTP verified successfully for user: ${userId}`);
      return true;
    } catch (error) {
      this.logger.error(`Error verifying OTP: ${error.message}`);
      return false;
    }
  }

  /**
   * Clean up expired OTPs (can be run as a cron job)
   */
  async cleanupExpiredOtps(): Promise<number> {
    const result = await this.prisma.otp.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } }, 
          { used: true }
        ],
      },
    });

    this.logger.log(`Cleaned up ${result.count} expired/used OTPs`);
    return result.count;
  }

  /**
   * Get remaining attempts for an OTP
   */
  async getRemainingAttempts(userId: string, type: OtpType): Promise<number> {
    const otp = await this.prisma.otp.findFirst({
      where: {
        userId,
        type,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!otp) {
      return 0;
    }

    return Math.max(0, this.MAX_ATTEMPTS - otp.attempts);
  }
}