import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'prisma/prisma.service';
import { Document as DocumentModel } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as pdf from 'pdf-parse';
import { UploadedFile } from './interface/file.interface';
import { CloudinaryService } from 'src/storage/cloudinary.service';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);
  private readonly uploadDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly cloudinary: CloudinaryService,
  ) {
    // Use ENV UPLOAD_DIR if provided, else default to /uploads/documents
    this.uploadDir =
      this.configService.get<string>('UPLOAD_DIR') ||
      path.resolve(process.cwd(), 'uploads', 'documents');
  }

  async uploadDocument(
    file: UploadedFile,
    businessId: string,
    userId: string,
  ): Promise<DocumentModel> {
    const business = await this.prisma.business.findFirst({
      where: { userId },
    });
    if (!business) {
      throw new BadRequestException(
        'Business not found for authenticated user',
      );
    }

    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/png',
      'image/webp',
    ];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('File type not supported');
    }

    // ✅ Validate file size (10MB max)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException('File size exceeds 10MB limit');
    }

    // ✅ Upload to Cloudinary
    const folderPrefix =
      this.configService.get<string>('CLOUDINARY_DOCS_FOLDER') ??
      'myapp/documents';
    const folder = `${folderPrefix}/${business.id}`;

    const isImage = file.mimetype.startsWith('image/');
    const resourceType = isImage ? 'image' : 'raw';

    const uploadRes = await this.cloudinary.uploadBuffer(file.buffer, {
      folder,
      resource_type: resourceType as any,
      filename_override: file.originalname,
      use_filename: true,
      unique_filename: true,
      overwrite: false,
    });

    // ✅ Save Cloudinary details to DB
    const savedDocument = await this.prisma.document.create({
      data: {
        businessId: business.id,
        filename: uploadRes.original_filename ?? file.originalname,
        originalName: file.originalname,
        fileSize: uploadRes.bytes ?? file.size,
        mimeType: file.mimetype,
        cloudinaryPublicId: uploadRes.public_id,
        cloudinaryUrl: uploadRes.secure_url,
        cloudinaryResourceType: uploadRes.resource_type as any,
        cloudinaryFormat: uploadRes.format ?? null,
      },
    });

    this.logger.log(
      `Uploaded to Cloudinary: ${uploadRes.public_id} for business ${business.id}`,
    );

    return savedDocument;
  }

  async getUserDocuments(
    businessId: string,
    userId: string,
  ): Promise<DocumentModel[]> {
    // Verify business belongs to user
    const business = await this.prisma.business.findFirst({
      where: { id: businessId, userId },
    });
    if (!business) {
      throw new BadRequestException('Business not found or access denied');
    }

    return this.prisma.document.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteDocument(
    documentId: string,
    businessId: string,
    userId: string,
  ): Promise<void> {
    const business = await this.prisma.business.findFirst({
      where: { id: businessId, userId },
    });
    if (!business) {
      throw new BadRequestException('Business not found or access denied');
    }

    const document = await this.prisma.document.findFirst({
      where: { id: documentId, businessId },
    });
    if (!document) {
      throw new BadRequestException('Document not found');
    }

    try {
      // Delete physical file
      if (document.filePath) {
        await fs.unlink(document.filePath).catch((error) => {
          this.logger.warn(`Could not delete physical file: ${error.message}`);
        });
      }

      // Delete database record
      await this.prisma.document.delete({ where: { id: documentId } });
      this.logger.log(`Document deleted: ${document.originalName}`);
    } catch (error: any) {
      this.logger.error(`Document deletion failed: ${error.message}`);
      throw new BadRequestException('Failed to delete document');
    }
  }
}
