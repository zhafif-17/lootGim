import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  CreateOrderDto,
  SubmitReviewDto,
  ValidateVoucherDto,
} from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('validate-voucher')
  validateVoucher(@Body() dto: ValidateVoucherDto) {
    return this.ordersService.validateVoucher(dto.code, dto.subtotal);
  }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(dto);
  }

  @Get(':invoiceNo/status')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  getInvoiceStatus(@Param('invoiceNo') invoiceNo: string) {
    return this.ordersService.getInvoiceStatus(invoiceNo);
  }

  @Get(':invoiceNo/delivery')
  getDelivery(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') token?: string,
  ) {
    return this.ordersService.getOrderDelivery(invoiceNo, token);
  }

  @Get(':invoiceNo')
  getOrderOrStatus(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') token?: string,
  ) {
    if (token !== undefined) {
      return this.ordersService.getOrderDelivery(invoiceNo, token);
    }
    return this.ordersService.getPublicOrderStatus(invoiceNo);
  }

  @Post(':invoiceNo/complete')
  complete(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') queryToken?: string,
    @Body('token') bodyToken?: string,
  ) {
    return this.ordersService.confirmOrderComplete(
      invoiceNo,
      queryToken ?? bodyToken,
    );
  }

  @Post(':invoiceNo/confirm')
  confirm(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') queryToken?: string,
    @Body('token') bodyToken?: string,
  ) {
    return this.ordersService.confirmOrderComplete(
      invoiceNo,
      queryToken ?? bodyToken,
    );
  }

  @Post(':invoiceNo/reviews')
  submitReview(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') token: string | undefined,
    @Body() dto: SubmitReviewDto,
  ) {
    return this.ordersService.submitOrderReview(invoiceNo, token, dto);
  }
}
