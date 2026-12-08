import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UpdateVariantDto } from './dto/update-product.dto';
import {
  MAX_STOCK_FILE_SIZE_BYTES,
  ProductsService,
} from './products.service';

@Controller('seller/variants')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerVariantsController {
  constructor(private readonly productsService: ProductsService) {}

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) variantId: number,
    @Body() dto: UpdateVariantDto,
  ) {
    return this.productsService.updateVariantById(user.sellerId!, variantId, dto);
  }

  @Post(':id/stock-upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_STOCK_FILE_SIZE_BYTES },
    }),
  )
  uploadStockFile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) variantId: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Berkas .txt stok wajib diunggah');
    }
    return this.productsService.uploadStockFromTxtFile(
      user.sellerId!,
      variantId,
      file,
    );
  }

  @Get(':id/stock')
  listStockItems(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) variantId: number,
  ) {
    return this.productsService.listVariantStockItems(user.sellerId!, variantId);
  }
}

@Controller('seller/stock')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerStockController {
  constructor(private readonly productsService: ProductsService) {}

  @Delete(':stockId')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('stockId', ParseIntPipe) stockId: number,
  ) {
    return this.productsService.deleteAvailableStockItem(
      user.sellerId!,
      stockId,
    );
  }
}
