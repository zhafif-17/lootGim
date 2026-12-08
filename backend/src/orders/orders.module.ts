import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { CheckoutController } from './checkout.controller';
import { MidtransService } from './midtrans.service';
import { ORDERS_ESCROW_QUEUE } from './orders.constants';
import { OrdersController } from './orders.controller';
import { OrdersEscrowProcessor } from './orders-escrow.processor';
import { OrdersEscrowService } from './orders-escrow.service';
import { OrdersService } from './orders.service';
import { WebhooksController } from './webhooks.controller';

@Module({
  imports: [BullModule.registerQueue({ name: ORDERS_ESCROW_QUEUE })],
  controllers: [OrdersController, CheckoutController, WebhooksController],
  providers: [
    OrdersService,
    MidtransService,
    OrdersEscrowService,
    OrdersEscrowProcessor,
  ],
  exports: [OrdersService, MidtransService, OrdersEscrowService],
})
export class OrdersModule {}
