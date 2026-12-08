import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CreateVariantDto {
  @IsString()
  @MinLength(1, { message: 'Nama varian wajib diisi' })
  @MaxLength(120, { message: 'Nama varian maksimal 120 karakter' })
  name: string;

  @IsInt({ message: 'Harga harus bilangan bulat (Rupiah)' })
  @Min(1, { message: 'Harga minimal Rp 1' })
  @Max(10000000, { message: 'Harga maksimal Rp 10.000.000' })
  price: number;
}

export class CreateProductDto {
  @IsString()
  @MinLength(5, { message: 'Nama produk minimal 5 karakter' })
  @MaxLength(120, { message: 'Nama produk maksimal 120 karakter' })
  name: string;

  @IsString()
  @MinLength(3, { message: 'Catalog key wajib diisi' })
  @MaxLength(160)
  @IsOptional()
  catalogKey?: string;

  @IsInt({ message: 'categoryId harus berupa angka' })
  categoryId: number;

  @IsString()
  @MinLength(50, { message: 'Deskripsi minimal 50 karakter' })
  description: string;

  @IsInt({ message: 'Masa garansi harus bilangan bulat' })
  @Min(0, { message: 'Masa garansi minimal 0 hari' })
  @Max(365, { message: 'Masa garansi maksimal 365 hari' })
  @IsOptional()
  warrantyDays?: number;

  @IsNumber()
  @Min(10, { message: 'Komisi affiliate minimal 10%' })
  @Max(20, { message: 'Komisi affiliate maksimal 20%' })
  @IsOptional()
  affiliateCommissionPercent?: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Minimal 1 varian produk' })
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  @IsOptional()
  variants?: CreateVariantDto[];
}
