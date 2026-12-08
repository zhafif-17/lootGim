import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterSellerDto {
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(160)
  email: string;

  @IsString()
  @MinLength(6, { message: 'Kata sandi minimal 6 karakter' })
  @MaxLength(72)
  password: string;

  @IsString()
  @MinLength(3, { message: 'Nama toko minimal 3 karakter' })
  @MaxLength(120)
  storeName: string;

  @IsString()
  @MinLength(2, { message: 'Nama pemilik minimal 2 karakter' })
  @MaxLength(120)
  ownerName: string;

  @IsOptional()
  @IsIn(['id', 'en'])
  locale?: string;
}
