import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import {
  AdminClaimsController,
  BuyerClaimsController,
  ClaimsEvidenceController,
  SellerClaimsController,
} from './claims.controller';
import { ClaimsService } from './claims.service';

@Module({
  imports: [OrdersModule],
  controllers: [
    BuyerClaimsController,
    SellerClaimsController,
    AdminClaimsController,
    ClaimsEvidenceController,
  ],
  providers: [ClaimsService],
  exports: [ClaimsService],
})
export class ClaimsModule {}
