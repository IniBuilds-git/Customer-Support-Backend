// src/email/email.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(EmailService.name);

  constructor(private configService: ConfigService) {
    // Set up the transporter with Mailtrap credentials
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAILTRAP_HOST'),
      port: this.configService.get<number>('MAILTRAP_PORT'),
      auth: {
        user: this.configService.get<string>('MAILTRAP_USER'),
        pass: this.configService.get<string>('MAILTRAP_PASS'),
      },
      debug: true, // Add this for debugging
    });

    // Log the configuration (redacted password for security)
    this.logger.log(`Email service configured with: 
      Host: ${this.configService.get<string>('MAILTRAP_HOST')}
      Port: ${this.configService.get<number>('MAILTRAP_PORT')}
      User: ${this.configService.get<string>('MAILTRAP_USER')}
    `);

    // Verify the connection
    this.transporter.verify((error, success) => {
      if (error) {
        this.logger.error('Email transport connection error:', error);
      } else {
        this.logger.log('Email transport connection established');
      }
    });
  }

  async sendVerificationEmail(email: string, otp: string): Promise<void> {
    try {
      const mailOptions = {
        from: this.configService.get<string>('EMAIL_FROM'),
        to: email,
        subject: 'Verify Your SME Support Assistant Account',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Welcome to Your AI Customer Support Assistant!</h2>
          <p>Thank you for setting up your SME customer support system. To activate your account, please verify your email address with the following code:</p>
          <div style="background-color: #f3f4f6; padding: 16px; text-align: center; font-size: 28px; letter-spacing: 8px; font-weight: bold; color: #2563eb; border-radius: 8px; margin: 20px 0;">
            ${otp}
          </div>
          <p style="color: #6b7280; font-size: 14px;">This verification code will expire in 15 minutes.</p>
          <p>Once verified, you can start configuring your knowledge base and connecting your communication channels.</p>
          <p>If you did not create this account, please ignore this email.</p>
          <div style="border-top: 1px solid #e5e7eb; margin-top: 24px; padding-top: 16px;">
            <p style="color: #6b7280; font-size: 14px;">Best regards,<br/>SME Support Assistant Team</p>
          </div>
        </div>
      `,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Verification email sent to ${email}`);
    } catch (error) {
      this.logger.error(
        `Failed to send verification email to ${email}:`,
        error,
      );
      this.logger.warn(`[DEV ONLY] Verification OTP for ${email}: ${otp}`);
      throw error;
    }
  }

  async sendCustomerSuspensionEmail(
    email: string,
    firstName: string,
    reason: string,
    description: string,
    category: string,
  ): Promise<void> {
    try {
      const mailOptions = {
        from: this.configService.get<string>('EMAIL_FROM'),
        to: email,
        subject: 'Important: Your Support Assistant Account Access Update',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">Account Access Update</h2>
          <p>Dear ${firstName},</p>
          <p>We're writing to inform you that your SME Support Assistant account access has been temporarily suspended.</p>
          
          <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 16px 0;">
            <p style="margin: 0;"><strong>Issue Category:</strong> ${category}</p>
            <p style="margin: 8px 0 0 0;"><strong>Reason:</strong> ${reason}</p>
            <p style="margin: 8px 0 0 0;"><strong>Details:</strong> ${description}</p>
          </div>
          
          <p>This action was taken to ensure the quality and reliability of our AI customer support service.</p>
          <p>If you believe this is an error or would like to discuss reinstatement, please contact our support team for assistance.</p>
          
          <div style="border-top: 1px solid #e5e7eb; margin-top: 24px; padding-top: 16px;">
            <p style="color: #6b7280; font-size: 14px;">Sincerely,<br/>SME Support Assistant Team</p>
          </div>
        </div>
      `,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Suspension email sent to ${email}`);
    } catch (error) {
      this.logger.error(`Failed to send suspension email to ${email}:`, error);
      throw error;
    }
  }

  async sendCustomerReactivationEmail(
    email: string,
    firstName: string,
  ): Promise<void> {
    try {
      const mailOptions = {
        from: this.configService.get<string>('EMAIL_FROM'),
        to: email,
        subject: 'Welcome Back! Your Support Assistant is Reactivated',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #059669;">Account Reactivated Successfully!</h2>
          <p>Dear ${firstName},</p>
          <p>Great news! Your SME Support Assistant account has been reactivated and is ready to use.</p>
          
          <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 0; color: #059669;">✅ Your AI customer support system is now active</p>
            <p style="margin: 8px 0 0 0; color: #059669;">✅ All connected channels are available</p>
            <p style="margin: 8px 0 0 0; color: #059669;">✅ Your knowledge base is accessible</p>
          </div>
          
          <p>You can now log in and continue managing your customer support automation. Your chatbots and email assistants will resume operation immediately.</p>
          <p>If you need any assistance getting started again, our support team is here to help.</p>
          
          <div style="border-top: 1px solid #e5e7eb; margin-top: 24px; padding-top: 16px;">
            <p style="color: #6b7280; font-size: 14px;">Best regards,<br/>SME Support Assistant Team</p>
          </div>
        </div>
      `,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Reactivation email sent to ${email}`);
    } catch (error) {
      this.logger.error(
        `Failed to send reactivation email to ${email}:`,
        error,
      );
      throw error;
    }
  }

  async sendPasswordResetEmail(email: string, otp: string): Promise<void> {
    try {
      const mailOptions = {
        from: this.configService.get<string>('EMAIL_FROM'),
        to: email,
        subject: 'Reset Your Support Assistant Password',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Password Reset Request</h2>
          <p>We received a request to reset your password for the SME Support Assistant.</p>
          <p>Please use the following verification code to proceed with resetting your password:</p>
          
          <div style="background-color: #f3f4f6; padding: 16px; text-align: center; font-size: 28px; letter-spacing: 8px; font-weight: bold; color: #2563eb; border-radius: 8px; margin: 20px 0;">
            ${otp}
          </div>
          
          <p style="color: #6b7280; font-size: 14px;">This code will expire in 15 minutes for security reasons.</p>
          <p>If you didn't request this password reset, please ignore this email. Your account remains secure.</p>
          
          <div style="border-top: 1px solid #e5e7eb; margin-top: 24px; padding-top: 16px;">
            <p style="color: #6b7280; font-size: 14px;">Best regards,<br/>SME Support Assistant Team</p>
          </div>
        </div>
      `,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Password reset email sent to ${email}`);
    } catch (error) {
      this.logger.error(
        `Failed to send password reset email to ${email}:`,
        error,
      );
      this.logger.warn(`[DEV ONLY] Password reset OTP for ${email}: ${otp}`);
      throw error;
    }
  }

  async resendVerificationEmail(email: string, otp: string): Promise<void> {
    try {
      const mailOptions = {
        from: this.configService.get<string>('EMAIL_FROM'),
        to: email,
        subject: 'New Verification Code - SME Support Assistant',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">New Verification Code</h2>
          <p>You requested a new verification code for your SME Support Assistant account.</p>
          <p>Please use the following code to complete your verification:</p>
          
          <div style="background-color: #f3f4f6; padding: 16px; text-align: center; font-size: 28px; letter-spacing: 8px; font-weight: bold; color: #2563eb; border-radius: 8px; margin: 20px 0;">
            ${otp}
          </div>
          
          <p style="color: #6b7280; font-size: 14px;">This code will expire in 15 minutes.</p>
          <p>If you didn't request this code, please ensure your account security by contacting our support team.</p>
          
          <div style="border-top: 1px solid #e5e7eb; margin-top: 24px; padding-top: 16px;">
            <p style="color: #6b7280; font-size: 14px;">Best regards,<br/>SME Support Assistant Team</p>
          </div>
        </div>
      `,
      };

      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Verification email resent to ${email}`);
    } catch (error) {
      this.logger.error(
        `Failed to resend verification email to ${email}:`,
        error,
      );
      this.logger.warn(
        `[DEV ONLY] Resent verification OTP for ${email}: ${otp}`,
      );
      throw error;
    }
  }
}
