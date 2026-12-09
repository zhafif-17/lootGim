import { Module } from '@nestjs/common';
import { AdminSellersController } from './admin-sellers.controller';
import { SellerDashboardController } from './seller-dashboard.controller';
import { SellerDashboardService } from './seller-dashboard.service';
import {
  PublicSellersAvatarController,
  SellerVerificationController,
} from './seller-verification.controller';
import { SellersService } from './sellers.service';

@Module({
  controllers: [
    SellerVerificationController,
    PublicSellersAvatarController,
    SellerDashboardController,
    AdminSellersController,
  ],
  providers: [SellersService, SellerDashboardService],
  exports: [SellersService, SellerDashboardService],
})
export class SellersModule {}
