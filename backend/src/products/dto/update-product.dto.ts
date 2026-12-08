import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ProductStatus } from '@prisma/client';

export class UpdateProductDto {
  @IsString()
  @MinLength(5, { message: 'Nama produk minimal 5 karakter' })
  @MaxLength(120, { message: 'Nama produk maksimal 120 karakter' })
  @IsOptional()
  name?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(160)
  @IsOptional()
  catalogKey?: string;

  @IsInt()
  @IsOptional()
  categoryId?: number;

  @IsString()
  @MinLength(50, { message: 'Deskripsi minimal 50 karakter' })
  @IsOptional()
  description?: string;

  @IsInt()
  @Min(0, { message: 'Masa garansi minimal 0 hari' })
  @Max(365, { message: 'Masa garansi maksimal 365 hari' })
  @IsOptional()
  warrantyDays?: number;

  @IsNumber()
  @Min(10, { message: 'Komisi affiliate minimal 10%' })
  @Max(20, { message: 'Komisi affiliate maksimal 20%' })
  @IsOptional()
  affiliateCommissionPercent?: number;

  @IsEnum(['DRAFT', 'ACTIVE', 'HIDDEN'] as const, {
    message: 'Status hanya boleh DRAFT, ACTIVE, atau HIDDEN',
  })
  @IsOptional()
  status?: ProductStatus;
}

export class UpdateVariantDto {
  @IsString()
  @MinLength(1, { message: 'Nama varian wajib diisi' })
  @MaxLength(120, { message: 'Nama varian maksimal 120 karakter' })
  @IsOptional()
  name?: string;

  @IsInt({ message: 'Harga harus bilangan bulat (Rupiah)' })
  @Min(1, { message: 'Harga minimal Rp 1' })
  @Max(10000000, { message: 'Harga maksimal Rp 10.000.000' })
  @IsOptional()
  price?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
