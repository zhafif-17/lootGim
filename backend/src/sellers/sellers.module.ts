import { Module } from '@nestjs/common';
import { AdminSellersController } from './admin-sellers.controller';
import { SellerDashboardController } from './seller-dashboard.controller';
import { SellerDashboardService } from './seller-dashboard.service';
import { SellerVerificationController } from './seller-verification.controller';
import { SellersService } from './sellers.service';

@Module({
  controllers: [
    SellerVerificationController,
    SellerDashboardController,
    AdminSellersController,
  ],
  providers: [SellersService, SellerDashboardService],
  exports: [SellersService, SellerDashboardService],
})
export class SellersModule {}
