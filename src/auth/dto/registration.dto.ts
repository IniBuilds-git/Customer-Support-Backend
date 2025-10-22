import { ApiProperty } from '@nestjs/swagger';
import { 
  IsEmail, 
  IsString, 
  MinLength, 
  MaxLength, 
  Matches, 
  IsIn, 
  IsNotEmpty,
  Validate 
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    description: 'Business email address',
    example: 'business@example.com'
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: '8-digit password',
    minLength: 8,
    maxLength: 8,
    pattern: '^[0-9]{8}$',
    example: '12345678'
  })
  @IsString()
  @MinLength(8)
  @MaxLength(8)
  @Matches(/^[0-9]{8}$/, {
    message: 'Password must be exactly 8 digits'
  })
  password: string;

  @ApiProperty({
    description: 'Password confirmation',
    example: '12345678'
  })
  @IsString()
  @IsNotEmpty()
  passwordConfirmation: string;

  @ApiProperty({
    description: 'Business name',
    example: 'Tech Solutions Inc.'
  })
  @IsString()
  @IsNotEmpty()
  businessName: string;

  @ApiProperty({
    description: 'Business address',
    example: '123 Business St, City, State 12345'
  })
  @IsString()
  @IsNotEmpty()
  businessAddress: string;

  @ApiProperty({
    description: 'Industry type',
    enum: ['Technology', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Education', 'Other'],
    example: 'Technology'
  })
  @IsIn(['Technology', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Education', 'Other'])
  industry: string;

  @ApiProperty({
    description: 'Number of employees',
    enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
    example: '11-50'
  })
  @IsIn(['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'])
  employeeCount: string;

  @ApiProperty({
    description: 'Monthly query volume',
    enum: ['0-1k', '1k-10k', '10k-50k', '50k-100k', '100k-500k', '500k+'],
    example: '1k-10k'
  })
  @IsIn(['0-1k', '1k-10k', '10k-50k', '50k-100k', '100k-500k', '500k+'])
  monthlyQueries: string;
}