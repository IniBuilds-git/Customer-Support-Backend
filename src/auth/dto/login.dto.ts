import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Business email address',
    example: 'business@example.com'
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: '8-digit password',
    example: '12345678'
  })
  @IsString()
  @MinLength(8)
  @MaxLength(8)
  @Matches(/^[0-9]{8}$/, {
    message: 'Password must be exactly 8 digits'
  })
  password: string;
}