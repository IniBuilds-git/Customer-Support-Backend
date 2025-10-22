import { CloudinaryModule } from './storage/cloudinary.module';
import { CloudinaryService } from './storage/cloudinary.service';
import { UserModule } from './user/user.module';
import { BusinessModule } from './business/business.module';
// app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email/email.module';

import { ChannelsModule } from './channels/channels.module';
import { ChannelsController } from './channels/channels.controller';
import { DocumentsModule } from './documents/documents.module';
import { DocumentsController } from './documents/documents.controller';
import { ShopifyModule } from './shopify/shopify.module';
import { ShopifyController } from './shopify/shopify.controller';
import { AuthController } from './auth/auth.controller';
import { PrismaModule } from 'prisma/prisma.module';
import { OtpModule } from './auth/otp.module';

@Module({
  imports: [
    CloudinaryModule,
    UserModule,
    BusinessModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    EmailModule,
    OtpModule,
    ChannelsModule,
    UserModule,
    BusinessModule,
    DocumentsModule,
    ShopifyModule,
  ],
  controllers: [
    AppController,
    AuthController,
    ChannelsController,
    DocumentsController,
  ],
  providers: [CloudinaryService, AppService],
})
export class AppModule {}
