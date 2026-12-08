import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EscrowStatus,
  LedgerType,
  OrderStatus,
  StockStatus,
} from '@prisma/client';
import { Queue, QueueEvents } from 'bullmq';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CATALOG_CACHE_PREFIX } from '../products/products.service';
import { RedisService } from '../redis/redis.service';
import {
  JOB_AUTO_RELEASE,
  JOB_DELIVER_ORDER,
  ORDERS_ESCROW_QUEUE,
  parseRedisConnectionOptions,
} from './orders.constants';

@Injectable()
export class OrdersEscrowService implements OnModuleDestroy {
  private readonly logger = new Logger(OrdersEscrowService.name);
  private queueEvents: QueueEvents | null = null;
  private queueEventsInit: Promise<QueueEvents | null> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Optional() private readonly redis?: RedisService,
    @Optional()
    @InjectQueue(ORDERS_ESCROW_QUEUE)
    private readonly escrowQueue?: Queue,
    @Optional()
    private readonly notificationsService?: NotificationsService,
  ) {}

  async onModuleDestroy() {
    if (this.queueEvents) {
      await this.queueEvents.close().catch(() => undefined);
      this.queueEvents = null;
    }
  }

  getReleaseHours(): number {
    const raw = Number(
      this.configService.get<string>('ESCROW_AUTO_RELEASE_HOURS') || 48,
    );
    return Number.isFinite(raw) && raw > 0 ? raw : 48;
  }

  private async getQueueEvents(): Promise<QueueEvents | null> {
    if (!this.escrowQueue) return null;
    if (this.queueEvents) return this.queueEvents;
    if (this.queueEventsInit) return this.queueEventsInit;

    this.queueEventsInit = (async () => {
      try {
        const events = new QueueEvents(ORDERS_ESCROW_QUEUE, {
          connection: parseRedisConnectionOptions(
            this.configService.get<string>('REDIS_URL'),
          ),
        });
        await events.waitUntilReady();
        this.queueEvents = events;
        return events;
      } catch (err: any) {
        this.logger.warn(
          `QueueEvents tidak siap (${err?.message ?? 'unknown'}). Melanjutkan tanpa waitUntilFinished.`,
        );
        return null;
      } finally {
        this.queueEventsInit = null;
      }
    })();

    return this.queueEventsInit;
  }

  async enqueueDeliverOrder(orderId: number, invoiceNo: string) {
    if (!this.escrowQueue) {
      return this.executeDeliverOrder(orderId, invoiceNo);
    }

    try {
      const events = await this.getQueueEvents();
      const job = await this.escrowQueue.add(
        JOB_DELIVER_ORDER,
        { orderId, invoiceNo },
        {
          jobId: `deliver-${invoiceNo}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      );

      if (events) {
        try {
          const result = (await job.waitUntilFinished(events, 4000)) as {
            invoiceNo: string;
            status: OrderStatus;
          };
          return result;
        } catch {
          // Worker may still be processing or Redis was slow; verify DB state below.
        }
      }

      const current = await this.prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      });
      if (current && current.status !== OrderStatus.PAID) {
        return { invoiceNo, status: current.status };
      }

      return this.executeDeliverOrder(orderId, invoiceNo);
    } catch (err: any) {
      this.logger.warn(
        `Antrean BullMQ deliver-order gagal untuk ${invoiceNo} (${err?.message ?? 'unknown'}). Eksekusi langsung.`,
      );
      return this.executeDeliverOrder(orderId, invoiceNo);
    }
  }

  async executeDeliverOrder(orderId: number, invoiceNo: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return { invoiceNo, status: OrderStatus.FAILED };
    }

    if (
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.COMPLETED ||
      order.status === OrderStatus.FAILED
    ) {
      return { invoiceNo, status: order.status };
    }

    const now = new Date();
    const releaseHours = this.getReleaseHours();
    const releaseAt = new Date(now.getTime() + releaseHours * 3600 * 1000);

    const txResult = await this.prisma.$transaction(async (tx) => {
      const productIds = [...new Set(order.items.map((i) => i.productId))];
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, warrantyDays: true },
      });
      const warrantyMap = new Map(products.map((p) => [p.id, p.warrantyDays]));

      const stockIdsByItem = new Map<number, number[]>();
      let hasShortage = false;

      for (const item of order.items) {
        const reserved = await tx.stockItem.findMany({
          where: {
            orderItemId: item.id,
            status: StockStatus.RESERVED,
          },
          select: { id: true },
          take: item.qty,
        });

        if (reserved.length < item.qty) {
          hasShortage = true;
          break;
        }
        stockIdsByItem.set(
          item.id,
          reserved.map((s) => s.id),
        );
      }

      if (hasShortage) {
        const itemIds = order.items.map((i) => i.id);
        if (itemIds.length > 0) {
          await tx.stockItem.updateMany({
            where: {
              orderItemId: { in: itemIds },
              status: StockStatus.RESERVED,
            },
            data: {
              status: StockStatus.AVAILABLE,
              orderItemId: null,
            },
          });
        }

        await tx.order.update({
          where: { id: order.id },
          data: { status: OrderStatus.FAILED },
        });

        await tx.refund.create({
          data: {
            orderId: order.id,
            amount: order.total,
            reason: 'Stok terkunci tidak mencukupi saat pengiriman',
            status: 'PENDING',
          },
        });

        return { status: OrderStatus.FAILED };
      }

      for (const item of order.items) {
        const warrantyDays = warrantyMap.get(item.productId) ?? 0;
        const warrantyUntil =
          warrantyDays > 0
            ? new Date(now.getTime() + warrantyDays * 24 * 3600 * 1000)
            : null;
        const stockIds = stockIdsByItem.get(item.id) ?? [];

        await tx.stockItem.updateMany({
          where: {
            id: { in: stockIds },
            status: StockStatus.RESERVED,
          },
          data: {
            status: StockStatus.SOLD,
            soldAt: now,
          },
        });

        await tx.orderItem.update({
          where: { id: item.id },
          data: {
            escrowStatus: EscrowStatus.HELD,
            warrantyUntil,
          },
        });

        await tx.product.update({
          where: { id: item.productId },
          data: {
            soldCount: { increment: item.qty },
          },
        });

        await tx.seller.update({
          where: { id: item.sellerId },
          data: {
            balanceHeld: { increment: item.sellerEarning },
          },
        });

        await tx.ledgerEntry.create({
          data: {
            sellerId: item.sellerId,
            orderItemId: item.id,
            type: LedgerType.HOLD,
            amount: item.sellerEarning,
            note: `Escrow order ${invoiceNo}`,
          },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.DELIVERED,
          deliveredAt: now,
          releaseAt,
        },
      });

      return { status: OrderStatus.DELIVERED };
    });

    await this.redis?.delByPattern(`${CATALOG_CACHE_PREFIX}*`);

    if (txResult.status === OrderStatus.DELIVERED) {
      await this.scheduleAutoRelease(order.id, invoiceNo, releaseHours);
      await this.notificationsService?.notifyOrderDelivered({
        invoiceNo: order.invoiceNo,
        buyerName: order.buyerName,
        buyerEmail: order.buyerEmail,
        buyerPhone: order.buyerPhone,
      });
    }

    return { invoiceNo, status: txResult.status };
  }

  async scheduleAutoRelease(
    orderId: number,
    invoiceNo: string,
    delayHours?: number,
  ) {
    if (!this.escrowQueue) return;

    const hours = delayHours ?? this.getReleaseHours();
    const delayMs = Math.max(0, Math.round(hours * 3600 * 1000));

    try {
      const existing = await this.escrowQueue.getJob(`auto-release-${invoiceNo}`);
      if (existing) {
        await existing.remove().catch(() => undefined);
      }

      await this.escrowQueue.add(
        JOB_AUTO_RELEASE,
        { orderId, invoiceNo },
        {
          jobId: `auto-release-${invoiceNo}`,
          delay: delayMs,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      );
    } catch (err: any) {
      this.logger.warn(
        `Gagal menjadwalkan auto-release untuk ${invoiceNo}: ${err?.message ?? 'unknown'}`,
      );
    }
  }

  async cancelAutoRelease(invoiceNo: string) {
    if (!this.escrowQueue) return;

    try {
      const job = await this.escrowQueue.getJob(`auto-release-${invoiceNo}`);
      if (job) {
        await job.remove();
      }
    } catch (err: any) {
      this.logger.warn(
        `Gagal membatalkan job auto-release untuk ${invoiceNo}: ${err?.message ?? 'unknown'}`,
      );
    }
  }

  async executeAutoRelease(orderId: number, invoiceNo: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return { invoiceNo, status: 'NOT_FOUND', released: false };
    }

    if (order.status === OrderStatus.DISPUTED) {
      await this.scheduleAutoRelease(order.id, order.invoiceNo, 1);
      return {
        invoiceNo: order.invoiceNo,
        status: OrderStatus.DISPUTED,
        deferred: true,
      };
    }

    if (order.status !== OrderStatus.DELIVERED) {
      return {
        invoiceNo: order.invoiceNo,
        status: order.status,
        skipped: true,
      };
    }

    return this.releaseOrderEscrow(
      order,
      `Auto-release escrow order ${order.invoiceNo}`,
    );
  }

  async confirmOrderDelivered(order: {
    id: number;
    invoiceNo: string;
    status: OrderStatus;
    items: { id: number; sellerId: number; sellerEarning: number; escrowStatus: EscrowStatus }[];
  }) {
    if (order.status === OrderStatus.COMPLETED) {
      return { invoiceNo: order.invoiceNo, status: OrderStatus.COMPLETED };
    }

    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException(
        'Hanya pesanan berstatus Kode Terkirim yang dapat dikonfirmasi selesai',
      );
    }

    const result = await this.releaseOrderEscrow(
      order,
      `Rilis escrow order ${order.invoiceNo}`,
    );
    await this.cancelAutoRelease(order.invoiceNo);
    return result;
  }

  private async releaseOrderEscrow(
    order: {
      id: number;
      invoiceNo: string;
      items: {
        id: number;
        sellerId: number;
        sellerEarning: number;
        escrowStatus: EscrowStatus;
      }[];
    },
    ledgerNote: string,
  ) {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        if (item.escrowStatus === EscrowStatus.HELD) {
          await tx.orderItem.update({
            where: { id: item.id },
            data: { escrowStatus: EscrowStatus.RELEASED },
          });

          await tx.seller.update({
            where: { id: item.sellerId },
            data: {
              balanceHeld: { decrement: item.sellerEarning },
              balanceAvailable: { increment: item.sellerEarning },
            },
          });

          await tx.ledgerEntry.create({
            data: {
              sellerId: item.sellerId,
              orderItemId: item.id,
              type: LedgerType.RELEASE,
              amount: item.sellerEarning,
              note: ledgerNote,
            },
          });
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.COMPLETED,
          completedAt: now,
        },
      });
    });

    return { invoiceNo: order.invoiceNo, status: OrderStatus.COMPLETED };
  }
}
