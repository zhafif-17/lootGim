import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  MinLength,
} from 'class-validator';

export class UploadStockDto {
  @IsInt({ message: 'variantId harus berupa angka' })
  variantId: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Minimal 1 kode stok' })
  @IsString({ each: true })
  @MinLength(1, { each: true, message: 'Kode stok tidak boleh kosong' })
  codes: string[];
}
