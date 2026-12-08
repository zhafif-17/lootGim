import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateChatThreadDto {
  @Type(() => Number)
  @IsInt({ message: 'productId harus berupa angka' })
  @Min(1)
  productId: number;

  @IsString()
  @MinLength(2, { message: 'Nama pembeli minimal 2 karakter' })
  @MaxLength(120, { message: 'Nama pembeli maksimal 120 karakter' })
  buyerName: string;

  @IsEmail({}, { message: 'Format email pembeli tidak valid' })
  @MaxLength(160)
  buyerEmail: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Pesan maksimal 1000 karakter' })
  initialMessage?: string;
}

export class SendChatMessageDto {
  @IsString({ message: 'Pesan wajib berupa teks' })
  @MinLength(1, { message: 'Pesan tidak boleh kosong' })
  @MaxLength(1000, { message: 'Pesan maksimal 1000 karakter' })
  body: string;
}
