import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { MidtransWebhookDto } from './dto/midtrans-webhook.dto';
import { OrdersService } from './orders.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('midtrans')
  @HttpCode(200)
  handleMidtrans(@Body() dto: MidtransWebhookDto) {
    return this.ordersService.handleMidtransWebhook(dto);
  }
}
