import { ChannelsModule } from './channels/channels.module';
import { ChannelsController } from './channels/channels.controller';
import { DocumentsModule } from './documents/documents.module';
import { DocumentsController } from './documents/documents.controller';
import { ShopifyModule } from './shopify/shopify.module';
import { ShopifyController } from './shopify/shopify.controller';
import { AuthModule } from './auth/auth.module';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [ChannelsModule, DocumentsModule, ShopifyModule, AuthModule],
  controllers: [
    ChannelsController,
    DocumentsController,
    ShopifyController,
    AuthController,
    AppController,
  ],
  providers: [AuthService, AppService],
})
export class AppModule {}
