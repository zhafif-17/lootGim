import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CategoriesController } from './categories.controller';
import { PublicProductsController } from './public-products.controller';
import { SellerProductsController } from './seller-products.controller';
import {
  SellerStockController,
  SellerVariantsController,
} from './seller-variants.controller';
import { ProductsService } from './products.service';

@Module({
  controllers: [
    SellerProductsController,
    SellerVariantsController,
    SellerStockController,
    CategoriesController,
    PublicProductsController,
    CatalogController,
  ],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
