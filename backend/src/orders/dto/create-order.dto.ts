import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CheckoutItemDto {
  @IsInt()
  @Min(1)
  variantId: number;

  @IsInt()
  @Min(1)
  @Max(50)
  qty: number;
}

export class CreateOrderDto {
  @IsString()
  @MinLength(2, { message: 'Nama lengkap minimal 2 karakter' })
  @MaxLength(120)
  buyerName: string;

  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(160)
  buyerEmail: string;

  @IsString()
  @Matches(/^(08|628)\d{8,11}$/, {
    message: 'Nomor WhatsApp tidak valid (contoh: 081234567890)',
  })
  buyerPhone: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  voucherCode?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Keranjang tidak boleh kosong' })
  @ArrayMaxSize(10, { message: 'Maksimal 10 varian berbeda per pesanan' })
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[];
}

export class ValidateVoucherDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  code: string;

  @IsInt()
  @Min(0)
  subtotal: number;
}

export class SubmitReviewDto {
  @IsInt()
  @Min(1)
  orderItemId: number;

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @MinLength(5, { message: 'Ulasan minimal 5 karakter' })
  @MaxLength(1000)
  body: string;
}
