import { Controller, Get, Query } from '@nestjs/common';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { ProductsService } from './products.service';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('products')
  listProducts(@Query() query: CatalogQueryDto) {
    return this.productsService.listPublicProducts({
      categorySlug: query.category,
      search: query.search ?? query.q,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      minRating: query.minRating,
      sort: query.sort,
      page: query.page,
      take: query.take ?? query.limit,
    });
  }
}
