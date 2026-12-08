import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterAffiliateDto {
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(160)
  email: string;

  @IsString()
  @MinLength(6, { message: 'Kata sandi minimal 6 karakter' })
  @MaxLength(72)
  password: string;

  @IsString()
  @MinLength(2, { message: 'Nama lengkap minimal 2 karakter' })
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'Kode referral minimal 3 karakter' })
  @MaxLength(20)
  @Matches(/^[A-Za-z0-9]+$/, {
    message: 'Kode referral hanya boleh huruf dan angka',
  })
  referralCode?: string;

  @IsOptional()
  @IsIn(['id', 'en'])
  locale?: string;
}
