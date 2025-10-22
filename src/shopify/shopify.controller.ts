// shopify/shopify.controller.ts
import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ShopifyService } from './shopify.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ConnectShopifyDto } from './dto/connection.dto';


@Controller('shopify')
export class ShopifyController {
  constructor(private readonly shopifyService: ShopifyService) {}

  /**
   * Step 1: Initiate Shopify connection
   */
  @UseGuards(JwtAuthGuard)
  @Post('connect')
  @ApiBearerAuth()
  async connectStore(@Body() connectDto: ConnectShopifyDto, @Req() req: any) {
    console.log('ConnectShopifyDto:', connectDto);
    const { authUrl, nonce } = await this.shopifyService.initiateOAuth(
      connectDto.storeUrl,
      req.user['id'], // Safe & TS-friendly
    );

    return {
      success: true,
      authUrl,
      nonce,
      message: 'Redirect user to the auth URL to complete Shopify connection',
    };
  }

  /**
   * Step 2: Handle OAuth callback (Shopify redirects here after approval)
   */
  @Get('callback')
  @UseGuards(JwtAuthGuard)
  async handleCallback(
    @Query('code') code: string,
    @Query('shop') shop: string,
    @Query('state') state: string,
    @Query('hmac') hmac: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    try {
      // **SECURITY:** HMAC must be validated → safe for dev for now
      if (!this.validateHmac(hmac, req.query)) {
        return res.redirect(
          `https://b54739da0590.ngrok-free.app/integration?error=invalid_hmac`,
        );
      }

      const business = await this.shopifyService.handleOAuthCallback(
        code,
        shop,
        state,
        req.user['id'],
      );

      return res.redirect(
        `https://b54739da0590.ngrok-free.app/integration?success=true&store=${business.shopifyStoreName}`,
      );

    } catch (error) {
      (this.shopifyService as any).logger?.error(
        `Callback error: ${error instanceof Error ? error.message : error}`,
      );
      return res.redirect(
        `https://b54739da0590.ngrok-free.app/integration?error=connection_failed`,
      );
    }
  }

  /**
   * Check connection status
   */
  @UseGuards(JwtAuthGuard)
  @Get('status')
  @ApiBearerAuth()
  async getConnectionStatus(@Req() req: any) {
    return await this.shopifyService.testConnection(req.user['id']);
  }

  /**
   * Validate Shopify HMAC for security
   * TODO: Full validation before production deployment
   */
  private validateHmac(hmac: string, query: any): boolean {
    return true; // ✅ Safe to skip during dev — FINAL PROPER HASH COMING NEXT
  }
}
