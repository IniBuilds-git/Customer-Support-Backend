import { IsNotEmpty, IsString } from 'class-validator';

export class ConnectShopifyDto {
  @IsString()
  @IsNotEmpty()
  storeUrl: string;
}
