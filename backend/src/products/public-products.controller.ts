import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ProductsService } from './products.service';

@Controller('products')
export class PublicProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  list(
    @Query('category') categorySlug?: string,
    @Query('search') search?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('minRating') minRating?: string,
    @Query('page') page?: string,
    @Query('take') take?: string,
    @Query('sort') sort?: string,
  ) {
    return this.productsService.listPublicProducts({
      categorySlug,
      search,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      page: page ? Number(page) : undefined,
      take: take ? Number(take) : undefined,
      sort,
    });
  }

  @Get('homepage')
  homepage() {
    return this.productsService.getHomepageData();
  }

  @Get('stores/:slug')
  getStore(@Param('slug') slug: string) {
    return this.productsService.getPublicStoreBySlug(slug);
  }

  @Get('images/:filename')
  async serveImage(
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const filePath = await this.productsService.getProductImageFile(filename);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(filePath);
  }

  @Get(':slug')
  getBySlug(@Param('slug') slug: string) {
    return this.productsService.getPublicProductBySlug(slug);
  }
}
