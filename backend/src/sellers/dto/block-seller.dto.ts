import { IsOptional, IsString, MaxLength } from 'class-validator';

export class BlockSellerDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
