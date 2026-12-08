import { IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class VerifySellerDto {
  @IsIn(['APPROVE', 'REJECT'], {
    message: 'Keputusan harus APPROVE atau REJECT',
  })
  decision: 'APPROVE' | 'REJECT';

  @ValidateIf((o: VerifySellerDto) => o.decision === 'REJECT')
  @IsString({ message: 'Catatan penolakan wajib diisi' })
  @MinLength(10, {
    message: 'Catatan penolakan minimal 10 karakter',
  })
  @MaxLength(255)
  @IsOptional()
  rejectNote?: string;
}
