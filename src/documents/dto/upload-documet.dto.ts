// src/documents/dto/upload-document.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class UploadDocumentDto {
  @ApiProperty({
    description: 'Business ID that owns the document',
    example: 'cju8p8x6s0000abcde1234567',
  })
  @IsString()
  @IsNotEmpty()
  businessId: string;
}
