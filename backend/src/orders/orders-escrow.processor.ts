import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  JOB_AUTO_RELEASE,
  JOB_DELIVER_ORDER,
  ORDERS_ESCROW_QUEUE,
} from './orders.constants';
import { OrdersEscrowService } from './orders-escrow.service';

export interface OrderEscrowJobData {
  orderId: number;
  invoiceNo: string;
}

@Processor(ORDERS_ESCROW_QUEUE)
export class OrdersEscrowProcessor extends WorkerHost {
  private readonly logger = new Logger(OrdersEscrowProcessor.name);

  constructor(private readonly escrowService: OrdersEscrowService) {
    super();
  }

  async process(job: Job<OrderEscrowJobData>): Promise<unknown> {
    if (job.name === JOB_DELIVER_ORDER) {
      this.logger.log(`Memproses job deliver-order untuk ${job.data.invoiceNo}`);
      return this.escrowService.executeDeliverOrder(
        job.data.orderId,
        job.data.invoiceNo,
      );
    }

    if (job.name === JOB_AUTO_RELEASE) {
      this.logger.log(`Memproses job auto-release untuk ${job.data.invoiceNo}`);
      return this.escrowService.executeAutoRelease(
        job.data.orderId,
        job.data.invoiceNo,
      );
    }

    return null;
  }
}
