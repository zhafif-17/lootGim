import { Controller, Get, Query } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { ProductsService } from './products.service';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  list(@Query('type') type?: CategoryType) {
    return this.productsService.listCategories(type);
  }
}
