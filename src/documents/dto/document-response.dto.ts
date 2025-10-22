import { ApiProperty } from '@nestjs/swagger';
import { Document as DocumentModel } from '@prisma/client';

export class DocumentResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() filename: string;
  @ApiProperty() originalName: string;
  @ApiProperty() fileSize: number;
  @ApiProperty() mimeType: string;
  @ApiProperty({ nullable: true }) filePath?: string | null;
  @ApiProperty({ nullable: true }) content?: string | null;
  @ApiProperty() businessId: string;
  @ApiProperty() isProcessed: boolean;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) createdAt?: Date | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) updatedAt?: Date | null;

  static fromPrisma(model: DocumentModel): DocumentResponseDto {
    const dto = new DocumentResponseDto();
    dto.id = model.id;
    dto.filename = model.filename;
    dto.originalName = model.originalName;
    dto.fileSize = model.fileSize;
    dto.mimeType = model.mimeType;
    dto.filePath = model.filePath ?? null;
    dto.businessId = model.businessId;
    dto.isProcessed = model.isProcessed;
    dto.createdAt = (model as any).createdAt ?? null;
    dto.updatedAt = (model as any).updatedAt ?? null;
    return dto;
  }
}
