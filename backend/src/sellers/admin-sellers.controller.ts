import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { BlockSellerDto } from './dto/block-seller.dto';
import { ListSellersQueryDto } from './dto/list-sellers-query.dto';
import { VerifySellerDto } from './dto/verify-seller.dto';
import { SellersService } from './sellers.service';

@Controller('admin/sellers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminSellersController {
  constructor(private readonly sellersService: SellersService) {}

  @Get()
  async listSellers(@Query() query: ListSellersQueryDto) {
    return this.sellersService.listSellersForAdmin(query);
  }

  @Patch(':id/verify')
  async verifySeller(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifySellerDto,
  ) {
    return this.sellersService.verifySellerByAdmin(id, dto);
  }

  @Patch(':id/block')
  async blockSeller(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: BlockSellerDto,
  ) {
    return this.sellersService.blockSellerByAdmin(id, dto);
  }

  @Get(':id/ktp')
  async getKtpImage(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const filePath = await this.sellersService.getKtpImageFile(id);
    return res.sendFile(filePath);
  }
}
