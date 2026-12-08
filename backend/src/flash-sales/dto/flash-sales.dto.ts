import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateFlashSaleDto {
  @Type(() => Number)
  @IsInt({ message: 'Varian produk tidak valid' })
  @Min(1, { message: 'Varian produk wajib dipilih' })
  variantId: number;

  @Type(() => Number)
  @IsInt({ message: 'Harga flash sale harus berupa bilangan bulat' })
  @Min(1, { message: 'Harga flash sale minimal 1 rupiah' })
  salePrice: number;

  @IsDateString({}, { message: 'Format waktu mulai tidak valid' })
  startsAt: string;

  @IsDateString({}, { message: 'Format waktu selesai tidak valid' })
  endsAt: string;
}

export class ListAdminFlashSalesQueryDto {
  @IsOptional()
  @IsString()
  status?: string;
}
