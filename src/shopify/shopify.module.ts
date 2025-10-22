import { Module } from '@nestjs/common';
import { ShopifyService } from './shopify.service';
import { ShopifyController } from './shopify.controller';
import { BusinessModule } from 'src/business/business.module';
import { PrismaModule } from 'prisma/prisma.module'; 

@Module({
  imports: [BusinessModule, PrismaModule], 
  providers: [ShopifyService],
  controllers: [ShopifyController],
})
export class ShopifyModule {}
