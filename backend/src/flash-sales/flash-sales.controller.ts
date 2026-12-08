import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  CreateFlashSaleDto,
  ListAdminFlashSalesQueryDto,
} from './dto/flash-sales.dto';
import { FlashSalesService } from './flash-sales.service';

@Controller('seller/flash-sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerFlashSalesController {
  constructor(private readonly flashSalesService: FlashSalesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFlashSaleDto,
  ) {
    return this.flashSalesService.createSellerFlashSale(user.sellerId!, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.flashSalesService.listSellerFlashSales(user.sellerId!);
  }

  @Patch(':id/disable')
  disable(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.flashSalesService.disableSellerFlashSale(user.sellerId!, id);
  }
}

@Controller('catalog/flash-sales')
export class CatalogFlashSalesController {
  constructor(private readonly flashSalesService: FlashSalesService) {}

  @Get('active')
  listActive() {
    return this.flashSalesService.listActiveFlashSales();
  }
}

@Controller('admin/flash-sales')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminFlashSalesController {
  constructor(private readonly flashSalesService: FlashSalesService) {}

  @Get()
  list(@Query() query: ListAdminFlashSalesQueryDto) {
    return this.flashSalesService.listAdminFlashSales(query.status);
  }

  @Patch(':id/disable')
  disable(@Param('id', ParseIntPipe) id: number) {
    return this.flashSalesService.disableAdminFlashSale(id);
  }
}
