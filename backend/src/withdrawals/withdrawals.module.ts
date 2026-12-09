import { Module } from '@nestjs/common';
import {
  AdminWithdrawalsController,
  AffiliateWithdrawalsController,
  SellerWithdrawalsController,
} from './withdrawals.controller';
import { WithdrawalsService } from './withdrawals.service';

@Module({
  controllers: [
    SellerWithdrawalsController,
    AffiliateWithdrawalsController,
    AdminWithdrawalsController,
  ],
  providers: [WithdrawalsService],
  exports: [WithdrawalsService],
})
export class WithdrawalsModule {}
