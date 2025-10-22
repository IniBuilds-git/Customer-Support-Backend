import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
  Req,
  Patch,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/registration.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Register a new business user',
    description: 'Creates a new user and business profile. Sends verification email with OTP.',
  })
  @ApiResponse({ 
    status: 201, 
    description: 'User successfully registered. Verification email sent.',
    schema: {
      example: {
        message: 'Registration successful. Please check your email to verify your account.',
        user: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          email: 'business@example.com',
        },
        business: {
          id: '123e4567-e89b-12d3-a456-426614174001',
          businessName: 'Tech Solutions Inc',
        },
      },
    },
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Invalid input or business already exists',
  })
  @ApiResponse({ 
    status: 500, 
    description: 'Internal server error',
  })
  async register(@Body() registerDto: RegisterDto) {
    try {
      const { user, business } = await this.authService.registerBusiness(registerDto);

      return {
        message: 'Registration successful. Please check your email to verify your account.',
        user: {
          id: user.id,
          email: user.email,
        },
        business: {
          id: business.id,
          businessName: business.businessName,
        },
      };
    } catch (error) {
      if (error.message === 'Business with this email already exists') {
        throw new BadRequestException(error.message);
      }
      if (error.message === 'Passwords do not match') {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Login user',
    description: 'Authenticates user and returns JWT access and refresh tokens',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Login successful',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        user: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          email: 'business@example.com',
          emailVerified: true,
        },
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Invalid credentials or email not verified',
  })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Verify email with OTP',
    description: 'Verifies user email address using the OTP sent via email',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Email verified successfully',
    schema: {
      example: {
        message: 'Email verified successfully',
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Invalid or expired OTP',
  })
  async verifyEmail(@Body() verifyEmailDto: VerifyEmailDto) {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Resend verification OTP',
    description: 'Sends a new verification OTP to the user email',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'OTP resent successfully',
    schema: {
      example: {
        message: 'Verification code has been resent to your email',
      },
    },
  })
  @ApiResponse({ 
    status: 400, 
    description: 'User not found or email already verified',
  })
  @ApiResponse({ 
    status: 429, 
    description: 'Too many requests. Please try again later.',
  })
  async resendOtp(@Body() resendOtpDto: ResendOtpDto) {
    return this.authService.resendVerificationOtp(resendOtpDto);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Request password reset',
    description: 'Sends password reset OTP to user email',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Password reset email sent',
    schema: {
      example: {
        message: 'If an account exists with this email, you will receive password reset instructions',
      },
    },
  })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Reset password with OTP',
    description: 'Resets user password using OTP verification',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Password reset successfully',
    schema: {
      example: {
        message: 'Password has been reset successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Invalid or expired OTP',
  })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @Patch('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Change password (authenticated)',
    description: 'Allows authenticated users to change their password',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Password changed successfully',
    schema: {
      example: {
        message: 'Password changed successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Current password is incorrect',
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized',
  })
  async changePassword(
    @Req() req: any,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(req.user.sub, changePasswordDto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Refresh access token',
    description: 'Gets a new access token using refresh token',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Token refreshed successfully',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Invalid or expired refresh token',
  })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshAccessToken(refreshTokenDto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get user profile',
    description: 'Retrieves authenticated user profile and business information',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Profile retrieved successfully',
    schema: {
      example: {
        user: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          email: 'business@example.com',
          emailVerified: true,
          createdAt: '2024-01-01T00:00:00.000Z',
        },
        business: {
          id: '123e4567-e89b-12d3-a456-426614174001',
          businessName: 'Tech Solutions Inc',
          businessAddress: '123 Tech Street',
          industry: 'Technology',
          employeeCount: 50,
          monthlyQueries: 1000,
        },
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized',
  })
  async getProfile(@Req() req: any) {
    return this.authService.getUserProfile(req.user.userId);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Logout user',
    description: 'Invalidates refresh token and logs out user',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Logged out successfully',
    schema: {
      example: {
        message: 'Logged out successfully',
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Unauthorized',
  })
  async logout(@Req() req: any, @Body() body: { refreshToken?: string }) {
    return this.authService.logout(req.user.sub, body.refreshToken);
  }

  @Get('verify-token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Verify JWT token',
    description: 'Checks if the current JWT token is valid',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Token is valid',
    schema: {
      example: {
        valid: true,
        userId: '123e4567-e89b-12d3-a456-426614174000',
        email: 'business@example.com',
      },
    },
  })
  @ApiResponse({ 
    status: 401, 
    description: 'Invalid or expired token',
  })
  async verifyToken(@Req() req: any) {
    return {
      valid: true,
      userId: req.user.sub,
      email: req.user.email,
    };
  }

  @Get('check-email')
  @ApiOperation({ 
    summary: 'Check if email exists',
    description: 'Checks if an email is already registered (useful for form validation)',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Email availability checked',
    schema: {
      example: {
        exists: true,
      },
    },
  })
  async checkEmail(@Body('email') email: string) {
    const exists = await this.authService.checkEmailExists(email);
    return { exists };
  }
}