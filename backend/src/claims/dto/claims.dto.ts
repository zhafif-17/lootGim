import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class OpenClaimDto {
  @Type(() => Number)
  @IsInt({ message: 'orderItemId harus berupa angka' })
  @Min(1)
  orderItemId: number;

  @IsString()
  @MinLength(20, { message: 'Alasan klaim minimal 20 karakter' })
  @MaxLength(2000, { message: 'Alasan klaim maksimal 2000 karakter' })
  reason: string;
}

export class RespondClaimDto {
  @IsString()
  @MinLength(5, { message: 'Tanggapan minimal 5 karakter' })
  @MaxLength(2000, { message: 'Tanggapan maksimal 2000 karakter' })
  body: string;
}

export class EscalateClaimDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;

  @IsOptional()
  @IsString()
  token?: string;
}

export class AdminDecideClaimDto {
  @IsIn(['RESOLVED_BUYER', 'RESOLVED_SELLER'], {
    message: 'Keputusan harus RESOLVED_BUYER atau RESOLVED_SELLER',
  })
  decision: 'RESOLVED_BUYER' | 'RESOLVED_SELLER';

  @IsOptional()
  @IsString()
  @MaxLength(255)
  resolvedNote?: string;
}
