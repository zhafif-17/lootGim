import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  CreateOrderDto,
  ValidateVoucherDto,
} from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('validate-voucher')
  validateVoucher(@Body() dto: ValidateVoucherDto) {
    return this.ordersService.validateVoucher(dto.code, dto.subtotal);
  }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  checkout(@Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(dto);
  }
}
