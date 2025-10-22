import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Req,
  Body,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  Query,
} from '@nestjs/common';
import { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiOkResponse, ApiConsumes, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { DocumentResponseDto } from './dto/document-response.dto';
import { UploadDocumentDto } from './dto/upload-documet.dto';
import { BusinessQueryDto } from './dto/business-query.dto';


@ApiTags('Documents')
@ApiBearerAuth() 
@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload a document for a business', description: 'Accepts a file and associates it with a business owned by the authenticated user.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Multipart form-data with file and businessId',
    schema: {
      type: 'object',
      properties: {
        businessId: { type: 'string', example: 'cju8p8x6s0000abcde1234567' },
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['businessId', 'file'],
    },
  })
  @ApiOkResponse({ type: DocumentResponseDto })
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({
            fileType: /(pdf|doc|docx|txt|csv|xls|xlsx)$/i,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body() uploadDto: UploadDocumentDto,
    @Req() req: Request & { user: { id: string } },
  ): Promise<DocumentResponseDto> {
    const doc = await this.documentsService.uploadDocument(
      file,
      uploadDto.businessId,
      req.user.id,
    );
    return DocumentResponseDto.fromPrisma(doc);
  }

  @Get('business/:businessId')
  @ApiOperation({ summary: 'List documents for a business' })
  @ApiOkResponse({ type: DocumentResponseDto, isArray: true })
  async getBusinessDocuments(
    @Param('businessId') businessId: string,
    @Req() req: Request & { user: { id: string } },
  ): Promise<DocumentResponseDto[]> {
    const docs = await this.documentsService.getUserDocuments(
      businessId,
      req.user.id,
    );
    return docs.map(DocumentResponseDto.fromPrisma);
  }


  @Delete(':documentId')
  @ApiOperation({ summary: 'Delete a document' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: { message: { type: 'string' } },
      example: { message: 'Document deleted successfully' },
    },
  })
  async deleteDocument(
    @Param('documentId') documentId: string,
    @Query() query: BusinessQueryDto, // expects ?businessId=
    @Req() req: Request & { user: { id: string } },
  ): Promise<{ message: string }> {
    await this.documentsService.deleteDocument(
      documentId,
      query.businessId,
      req.user.id,
    );
    return { message: 'Document deleted successfully' };
  }
}
