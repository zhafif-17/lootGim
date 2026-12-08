import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import {
  AdminFlashSalesController,
  CatalogFlashSalesController,
  SellerFlashSalesController,
} from './flash-sales.controller';
import { FlashSalesService } from './flash-sales.service';

@Module({
  imports: [ProductsModule],
  controllers: [
    SellerFlashSalesController,
    CatalogFlashSalesController,
    AdminFlashSalesController,
  ],
  providers: [FlashSalesService],
  exports: [FlashSalesService],
})
export class FlashSalesModule {}
