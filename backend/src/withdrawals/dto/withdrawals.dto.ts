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

export class CreateWithdrawalDto {
  @Type(() => Number)
  @IsInt({ message: 'Jumlah penarikan harus berupa bilangan bulat' })
  @Min(1, { message: 'Jumlah penarikan minimal Rp 1' })
  amount: number;

  @IsIn(['BANK', 'EWALLET'], {
    message: 'Metode tujuan harus BANK atau EWALLET',
  })
  method: 'BANK' | 'EWALLET';

  @IsString()
  @MinLength(2, { message: 'Nama bank atau penyedia e-wallet wajib diisi' })
  @MaxLength(60, { message: 'Nama tujuan maksimal 60 karakter' })
  destinationName: string;

  @IsString()
  @MinLength(5, { message: 'Nomor rekening atau e-wallet minimal 5 karakter' })
  @MaxLength(40, { message: 'Nomor rekening atau e-wallet maksimal 40 karakter' })
  accountNumber: string;

  @IsString()
  @MinLength(2, { message: 'Nama pemilik rekening wajib diisi' })
  @MaxLength(120, { message: 'Nama pemilik rekening maksimal 120 karakter' })
  accountName: string;
}

export class ProcessWithdrawalDto {
  @IsIn(['PAID', 'REJECTED'], {
    message: 'Status keputusan harus PAID atau REJECTED',
  })
  status: 'PAID' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Catatan penolakan maksimal 255 karakter' })
  rejectNote?: string;
}

export class ListAdminWithdrawalsQueryDto {
  @IsOptional()
  @IsString()
  status?: string;
}
