import { VerifyMethod } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SubmitVerificationDto {
  @IsEnum(VerifyMethod, {
    message: 'Metode verifikasi harus KTP atau REKENING',
  })
  verifyMethod: VerifyMethod;

  @IsOptional()
  @IsString()
  @Matches(/^\d{16}$/, {
    message: 'Nomor KTP harus terdiri dari 16 digit angka',
  })
  idNumber?: string;

  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Nama bank minimal 2 karakter' })
  @MaxLength(60)
  bankName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{5,25}$/, {
    message: 'Nomor rekening harus berupa 5 sampai 25 digit angka',
  })
  bankAccountNumber?: string;

  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Nama pemilik rekening minimal 2 karakter' })
  @MaxLength(120)
  bankAccountName?: string;
}
