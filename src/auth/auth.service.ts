// auth/auth.service.ts
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from './dto/registration.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { OtpService } from './otp.service';
import { EmailService } from '../email/email.service';
import { PrismaService } from 'prisma/prisma.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private otpService: OtpService,
    private emailService: EmailService,
  ) {}

  async registerBusiness(registerDto: RegisterDto) {
    // Validate password confirmation
    if (registerDto.password !== registerDto.passwordConfirmation) {
      throw new BadRequestException('Passwords do not match');
    }

    // Check if business with the same email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: registerDto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('Business with this email already exists');
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(registerDto.password, 12);
    if (!hashedPassword) {
      this.logger.error('Failed to hash password during registration');
      throw new InternalServerErrorException('Error processing registration');
    }

    const result = await this.prisma.$transaction(
      async (tx: PrismaClient) => {
        // Create user
        const user = await tx.user.create({
          data: {
            email: registerDto.email.toLowerCase(),
            password: hashedPassword,
            emailVerified: false,
          },
        });

        // Create business profile using relation connection
        const business = await tx.business.create({
          data: {
            businessName: registerDto.businessName,
            businessAddress: registerDto.businessAddress,
            industry: registerDto.industry,
            employeeCount: registerDto.employeeCount,
            monthlyQueries: registerDto.monthlyQueries,
            user: {
              connect: {
                id: user.id,
              },
            },
          },
        });

        this.logger.debug(
          `User created with ID ${user.id}, password exists: ${!!user.password}`,
        );

        // This generates and sends OTP for email verification
        const otp = await this.otpService.createEmailVerificationOtp(
          user.id,
          tx,
        );

        this.logger.debug(
          `User created with ID ${user.id}, password exists: ${!!user.password}`,
        );

        return { user, business, otp };
      },
      {
        maxWait: 10000,
        timeout: 10000,
      },
    );

    try {
      await this.emailService.sendVerificationEmail(
        result.user.email,
        result.otp,
      );
      this.logger.log(`Verification email sent to ${result.user.email}`);
    } catch (emailError) {
      // this logs email error but doesn't fail the registration
      this.logger.error(
        `Failed to send verification email: ${emailError.message}`,
      );
    }
    this.logger.log(
      `User registered successfully: ${result.user.email} (${result.user.id})`,
    );

    return {
      user: result.user,
      business: result.business,
      message: 'Registration successful. Verification email sent.',
    };
  }

  async login(loginDto: LoginDto) {
    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if email is verified
    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email before logging in. Check your inbox for the verification code.',
      );
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    this.logger.log(`User logged in successfully: ${user.email} (${user.id})`);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
      },
    };
  }

  async verifyEmail(verifyEmailDto: VerifyEmailDto) {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: verifyEmailDto.email.toLowerCase() },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Verify OTP
    const isValid = await this.otpService.verifyEmailOtp(
      String(user.id),
      verifyEmailDto.otp,
    );

    if (!isValid) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    // Update user as verified
    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    });

    // Generate tokens
    const tokens = await this.generateTokens(user);

    this.logger.log(`Email verified for user: ${user.email} (${user.id})`);

    return {
      message: 'Email verified successfully',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async resendVerificationOtp(resendOtpDto: ResendOtpDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: resendOtpDto.email.toLowerCase() },
    });

    if (!user) {
      // Don't reveal if user exists for security
      return { message: 'Verification code has been resent to your email' };
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Generate and send new OTP
    const otp = await this.otpService.createEmailVerificationOtp(
      String(user.id),
    );
    await this.emailService.sendVerificationEmail(user.email, otp);

    this.logger.log(`OTP resent for user: ${user.email} (${user.id})`);

    return { message: 'Verification code has been resent to your email' };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: forgotPasswordDto.email.toLowerCase() },
    });

    // Don't reveal if user exists for security
    if (!user) {
      return {
        message:
          'If an account exists with this email, you will receive password reset instructions',
      };
    }

    // Generate and send password reset OTP
    const otp = await this.otpService.createPasswordResetOtp(String(user.id));
    await this.emailService.sendPasswordResetEmail(user.email, otp);

    this.logger.log(
      `Password reset requested for user: ${user.email} (${user.id})`,
    );

    return {
      message:
        'If an account exists with this email, you will receive password reset instructions',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    if (
      resetPasswordDto.newPassword !== resetPasswordDto.passwordConfirmation
    ) {
      throw new BadRequestException('Passwords do not match');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: resetPasswordDto.email.toLowerCase() },
    });

    if (!user) {
      throw new BadRequestException('Invalid reset request');
    }

    // Verify OTP
    const isValid = await this.otpService.verifyPasswordResetOtp(
      String(user.id),
      resetPasswordDto.otp,
    );

    if (!isValid) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 12);

    // Update password
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    this.logger.log(`Password reset for user: ${user.email} (${user.id})`);

    return { message: 'Password has been reset successfully' };
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    if (
      changePasswordDto.newPassword !== changePasswordDto.passwordConfirmation
    ) {
      throw new BadRequestException('Passwords do not match');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 12);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    this.logger.log(`Password changed for user: ${user.email} (${user.id})`);

    return { message: 'Password changed successfully' };
  }

  async refreshAccessToken(refreshTokenDto: RefreshTokenDto) {
    try {
      const payload = await this.jwtService.verifyAsync(
        refreshTokenDto.refreshToken,
        {
          secret:
            this.configService.get('JWT_REFRESH_SECRET') ||
            this.configService.get('JWT_SECRET'),
        },
      );

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const newAccessToken = await this.jwtService.signAsync(
        {
          sub: user.id,
          email: user.email,
        },
        {
          expiresIn: '7d',
          secret: this.configService.get('JWT_SECRET'),
        },
      );

      return { accessToken: newAccessToken };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async getUserProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        business: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Remove sensitive data
    const { password, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      business: user.business,
    };
  }

  async logout(userId: string, refreshToken?: string) {
    // Optionally invalidate refresh token in database
    // This would require storing refresh tokens in the database
    // For now, we'll just log the logout

    this.logger.log(`User logged out: ${userId}`);

    return { message: 'Logged out successfully' };
  }

  async validateUser(email: string, inputPassword: string): Promise<any> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email.toLowerCase().trim() },
        select: {
          id: true,
          email: true,
          password: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        this.logger.debug(`Validation failed: User not found - ${email}`);
        return null;
      }

      let isPasswordValid = false;
      try {
        isPasswordValid = await bcrypt.compare(inputPassword, user.password);
      } catch (error) {
        this.logger.error(
          `Password validation error for ${email}: ${error.message}`,
        );
        return null;
      }

      if (!isPasswordValid) {
        this.logger.debug(`Validation failed: Invalid password - ${email}`);
        return null;
      }

      this.logger.debug(`User validation successful - ${email}`);

      // Return user data without password hash
      const { password, ...result } = user;
      return result;
    } catch (error) {
      this.logger.error(`User validation error: ${error.message}`, error.stack);
      return null;
    }
  }

  async checkEmailExists(email: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    return !!user;
  }

  private async generateTokens(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '7d',
      secret: this.configService.get('JWT_SECRET'),
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      expiresIn: '30d',
      secret:
        this.configService.get('JWT_REFRESH_SECRET') ||
        this.configService.get('JWT_SECRET'),
    });

    return { accessToken, refreshToken };
  }
}
