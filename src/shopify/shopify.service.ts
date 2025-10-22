// shopify/shopify.service.ts
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class ShopifyService {
  private readonly logger = new Logger(ShopifyService.name);

  constructor(private prisma: PrismaService) {}

  async initiateOAuth(storeUrl: string, userId: string): Promise<{ authUrl: string; nonce: string }> {
    const cleanStoreUrl = this.cleanShopifyUrl(storeUrl);
    if (!cleanStoreUrl) throw new BadRequestException('Invalid Shopify store URL');

    const nonce = crypto.randomBytes(16).toString('hex');
    const scopes = [
      'read_products',
      'read_customers',
      'read_orders',
      'read_content',
      'read_locations',
      'read_shipping',
      'read_analytics',
    ].join(',');

    const redirectUri = `${process.env.APP_URL}/shopify/callback`;

    const authUrl = `https://${cleanStoreUrl}/admin/oauth/authorize?client_id=${process.env.SHOPIFY_API_KEY}&scope=${scopes}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&state=${nonce}&grant_options[]=per-user`;

    this.logger.log(`OAuth initiated for user ${userId}, store ${cleanStoreUrl}`);
    return { authUrl, nonce };
  }

  async handleOAuthCallback(code: string, shop: string, state: string, userId: string) {
    this.logger.log(`OAuth callback received for shop: ${shop}`);

    if (!this.isValidShopifyDomain(shop)) {
      throw new BadRequestException('Invalid Shopify domain');
    }

    const accessToken = await this.exchangeCodeForAccessToken(code, shop);
    const storeDetails = await this.getShopDetails(shop, accessToken);

    const business = await this.prisma.business.findFirst({ where: { userId } });
    if (!business) throw new BadRequestException('Business not found for user');

    return this.prisma.business.update({
      where: { id: business.id },
      data: {
        shopifyAccessToken: accessToken,
        shopifyStoreUrl: shop,
        shopifyStoreName: storeDetails.name,
        isShopifyConnected: true,
        shopifyConnectedAt: new Date(),
      },
    });
  }

  async testConnection(userId: string) {
    try {
      const business = await this.prisma.business.findFirst({ where: { userId } });
      if (!business?.isShopifyConnected || !business.shopifyAccessToken) {
        return { success: false };
      }

      const storeDetails = await this.getShopDetails(
        business.shopifyStoreUrl!,
        business.shopifyAccessToken,
      );

      return {
        success: true,
        store: {
          name: storeDetails.name,
          domain: storeDetails.domain,
          email: storeDetails.email,
          plan: storeDetails.plan_name,
        },
      };
    } catch (error) {
      this.logger.error(`Connection test failed for user ${userId}: ${error.message}`);
      return { success: false };
    }
  }

  private async exchangeCodeForAccessToken(code: string, shop: string): Promise<string> {
    const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code,
      }),
    });

    if (!response.ok) throw new Error(`Token exchange failed: ${response.status} - ${await response.text()}`);

    return (await response.json()).access_token;
  }

  private async getShopDetails(shop: string, accessToken: string): Promise<any> {
    const response = await fetch(`https://${shop}/admin/api/2023-10/shop.json`, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) throw new Error(`Failed to fetch shop details: ${response.status}`);
    return (await response.json()).shop;
  }

  private cleanShopifyUrl(storeUrl: string): string {
    let cleanUrl = storeUrl.replace(/https?:\/\//, '').split('/')[0];
    if (!cleanUrl.includes('.myshopify.com') && !cleanUrl.includes('.')) {
      cleanUrl += '.myshopify.com';
    }
    return cleanUrl;
  }

  private isValidShopifyDomain(domain: string): boolean {
    return /^[a-zA-Z0-9][a-zA-Z0-9\-]*\.myshopify\.com$/.test(domain);
  }
}
