import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({
    description: 'JWT access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  })
  access_token: string;

  @ApiProperty({
    description: 'Token expiration time',
    example: '1h'
  })
  expires_in: string;

  @ApiProperty({
    description: 'Token type',
    example: 'Bearer'
  })
  token_type: string;

  @ApiProperty({
    description: 'User information'
  })
  user: {
    id: number;
    email: string;
    business: {
      businessName: string;
      industry: string;
      employeeCount: string;
    };
  };
}