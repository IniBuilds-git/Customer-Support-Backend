import { Prisma } from 'generated/prisma';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';


import { Module } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { CloudinaryService } from 'src/storage/cloudinary.service';

@Module({
  exports: [DocumentsService],
  controllers: [DocumentsController],
  providers: [DocumentsService, PrismaService, CloudinaryService],
})
export class DocumentsModule {}
