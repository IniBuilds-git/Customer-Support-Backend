import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class BusinessQueryDto {
  @ApiProperty({
    description: 'Business ID (used in query string)',
    example: 'cju8p8x6s0000abcde1234567',
  })
  @IsString()
  @IsNotEmpty()
  businessId: string;
}
