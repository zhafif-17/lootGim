import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EscrowStatus,
  OrderStatus,
  OrderType,
  Prisma,
  ProductStatus,
  ReviewStatus,
  SellerStatus,
  StockStatus,
} from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CATALOG_CACHE_PREFIX } from '../products/products.service';
import { decryptStockCode } from '../products/stock-crypto.util';
import { RedisService } from '../redis/redis.service';
import { CreateOrderDto, SubmitReviewDto } from './dto/create-order.dto';
import { MidtransWebhookDto } from './dto/midtrans-webhook.dto';
import { MidtransService } from './midtrans.service';
import { OrdersEscrowService } from './orders-escrow.service';

@Injectable()
export class OrdersService {
  private fallbackEscrow?: OrdersEscrowService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Optional() private readonly redis?: RedisService,
    @Optional() private readonly midtransService?: MidtransService,
    @Optional() private readonly escrowService?: OrdersEscrowService,
    @Optional() private readonly notificationsService?: NotificationsService,
  ) {}

  private get escrow(): OrdersEscrowService {
    if (this.escrowService) return this.escrowService;
    this.fallbackEscrow ??= new OrdersEscrowService(
      this.prisma,
      this.configService,
      this.redis,
      undefined,
      this.notificationsService,
    );
    return this.fallbackEscrow;
  }

  private get stockEncryptionKey(): string | undefined {
    return this.configService.get<string>('STOCK_ENCRYPTION_KEY');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token.trim()).digest('hex');
  }

  private generateInvoiceNo(): string {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const rand = randomBytes(3).toString('hex').toUpperCase();
    return `LG-${yy}${mm}${dd}-${rand}`;
  }

  async validateVoucher(code: string, subtotal: number) {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      throw new BadRequestException('Masukkan kode voucher');
    }

    const voucher = await this.prisma.voucher.findFirst({
      where: { code: normalized },
    });

    if (!voucher) {
      throw new NotFoundException('Kode voucher tidak ditemukan');
    }
    if (!voucher.isActive) {
      throw new BadRequestException('Voucher tidak aktif');
    }
    if (voucher.expiresAt && new Date() > voucher.expiresAt) {
      throw new BadRequestException('Voucher sudah kedaluwarsa');
    }
    if (subtotal < voucher.minOrder) {
      throw new BadRequestException(
        `Minimum pembelian Rp ${voucher.minOrder.toLocaleString('id-ID')} untuk voucher ini`,
      );
    }

    return {
      id: voucher.id,
      code: voucher.code,
      value: voucher.value,
      minOrder: voucher.minOrder,
    };
  }

  async createOrder(dto: CreateOrderDto) {
    // Merge duplicate variantId quantities cleanly
    const qtyMap = new Map<number, number>();
    for (const item of dto.items) {
      qtyMap.set(item.variantId, (qtyMap.get(item.variantId) ?? 0) + item.qty);
    }
    const mergedItems = Array.from(qtyMap.entries()).map(([variantId, qty]) => ({
      variantId,
      qty,
    }));

    const accessToken = randomBytes(24).toString('hex');
    const accessTokenHash = this.hashToken(accessToken);
    const now = new Date();

    const order = await this.prisma.$transaction(async (tx) => {
      const variants = await tx.productVariant.findMany({
        where: { id: { in: mergedItems.map((i) => i.variantId) } },
        include: {
          product: {
            include: {
              category: { select: { platformCommissionPercent: true } },
              seller: { select: { id: true, status: true } },
            },
          },
          flashSales: {
            where: {
              isActive: true,
              startsAt: { lte: now },
              endsAt: { gt: now },
            },
            orderBy: { salePrice: 'asc' },
            take: 1,
          },
        },
      });

      const variantMap = new Map(variants.map((v) => [v.id, v]));

      let subtotal = 0;
      const preparedItems: {
        variantId: number;
        productId: number;
        productName: string;
        sellerId: number;
        qty: number;
        unitPrice: number;
        lineTotal: number;
        platformFee: number;
        sellerEarning: number;
      }[] = [];

      for (const reqItem of mergedItems) {
        const variant = variantMap.get(reqItem.variantId);
        if (
          !variant ||
          !variant.isActive ||
          variant.product.status !== ProductStatus.ACTIVE ||
          variant.product.seller.status !== SellerStatus.VERIFIED
        ) {
          throw new BadRequestException(
            'Salah satu produk atau varian sudah tidak tersedia',
          );
        }

        const activeFlash = variant.flashSales[0];
        const unitPrice =
          activeFlash &&
          activeFlash.salePrice >= 1 &&
          activeFlash.salePrice < variant.price
            ? activeFlash.salePrice
            : variant.price;
        const lineTotal = unitPrice * reqItem.qty;
        subtotal += lineTotal;

        const commissionPercent = Number(
          variant.product.category.platformCommissionPercent,
        );
        const platformFee = Math.round((lineTotal * commissionPercent) / 100);
        const sellerEarning = Math.max(0, lineTotal - platformFee);

        preparedItems.push({
          variantId: variant.id,
          productId: variant.product.id,
          productName: variant.product.name,
          sellerId: variant.product.seller.id,
          qty: reqItem.qty,
          unitPrice,
          lineTotal,
          platformFee,
          sellerEarning,
        });
      }

      let voucherId: number | null = null;
      let discount = 0;
      if (dto.voucherCode?.trim()) {
        const normalizedCode = dto.voucherCode.trim().toUpperCase();
        const voucher = await tx.voucher.findFirst({
          where: { code: normalizedCode },
        });
        if (!voucher || !voucher.isActive) {
          throw new BadRequestException('Kode voucher tidak valid atau nonaktif');
        }
        if (voucher.expiresAt && now > voucher.expiresAt) {
          throw new BadRequestException('Voucher sudah kedaluwarsa');
        }
        if (subtotal < voucher.minOrder) {
          throw new BadRequestException(
            `Minimum pembelian Rp ${voucher.minOrder.toLocaleString('id-ID')} untuk voucher ini`,
          );
        }
        voucherId = voucher.id;
        discount = Math.min(voucher.value, subtotal);
      }

      const total = Math.max(0, subtotal - discount);

      let invoiceNo = this.generateInvoiceNo();
      while (await tx.order.findUnique({ where: { invoiceNo } })) {
        invoiceNo = this.generateInvoiceNo();
      }

      const createdOrder = await tx.order.create({
        data: {
          invoiceNo,
          orderType: OrderType.MARKETPLACE,
          buyerName: dto.buyerName.trim(),
          buyerEmail: dto.buyerEmail.trim().toLowerCase(),
          buyerPhone: dto.buyerPhone.trim(),
          subtotal,
          voucherId,
          discount,
          total,
          status: OrderStatus.PENDING_PAYMENT,
          accessTokenHash,
        },
      });

      for (const item of preparedItems) {
        const availableStocks = await tx.stockItem.findMany({
          where: {
            variantId: item.variantId,
            status: StockStatus.AVAILABLE,
          },
          orderBy: { id: 'asc' },
          take: item.qty,
          select: { id: true },
        });

        if (availableStocks.length < item.qty) {
          throw new BadRequestException(
            `Stok untuk "${item.productName}" tidak mencukupi (tersisa ${availableStocks.length})`,
          );
        }

        const orderItem = await tx.orderItem.create({
          data: {
            orderId: createdOrder.id,
            productId: item.productId,
            variantId: item.variantId,
            sellerId: item.sellerId,
            qty: item.qty,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
            platformFee: item.platformFee,
            affiliateFee: 0,
            sellerEarning: item.sellerEarning,
            escrowStatus: EscrowStatus.NONE,
          },
        });

        const stockIds = availableStocks.map((s) => s.id);
        const reserved = await tx.stockItem.updateMany({
          where: {
            id: { in: stockIds },
            status: StockStatus.AVAILABLE,
          },
          data: {
            status: StockStatus.RESERVED,
            orderItemId: orderItem.id,
          },
        });

        if (reserved.count !== item.qty) {
          throw new ConflictException(
            'Stok sedang diproses pembeli lain. Silakan coba lagi.',
          );
        }
      }

      await tx.payment.create({
        data: {
          orderId: createdOrder.id,
          midtransOrderId: invoiceNo,
          transactionStatus: 'pending',
          grossAmount: total,
        },
      });

      return { createdOrder, preparedItems };
    });

    let finalStatus = order.createdOrder.status;
    let snapToken: string | null = null;
    let snapRedirectUrl: string | null = null;

    if (order.createdOrder.total === 0) {
      const delivered = await this.markOrderPaidAndDeliver(
        order.createdOrder.id,
        order.createdOrder.invoiceNo,
        { paymentType: 'voucher', transactionStatus: 'settlement' },
      );
      finalStatus = delivered.status;
    } else if (this.midtransService) {
      const snap = await this.midtransService.createSnapTransaction({
        invoiceNo: order.createdOrder.invoiceNo,
        grossAmount: order.createdOrder.total,
        buyerName: dto.buyerName.trim(),
        buyerEmail: dto.buyerEmail.trim().toLowerCase(),
        buyerPhone: dto.buyerPhone.trim(),
        items: order.preparedItems.map((item) => ({
          id: `VAR-${item.variantId}`,
          name: item.productName,
          price: item.unitPrice,
          quantity: item.qty,
        })),
        discount: order.createdOrder.discount,
      });

      snapToken = snap.snapToken;
      snapRedirectUrl = snap.redirectUrl;

      if (snapToken) {
        await this.prisma.payment.updateMany({
          where: { orderId: order.createdOrder.id },
          data: { snapToken },
        });
      }
    }

    return {
      id: order.createdOrder.id,
      invoiceNo: order.createdOrder.invoiceNo,
      status: finalStatus,
      subtotal: order.createdOrder.subtotal,
      discount: order.createdOrder.discount,
      total: order.createdOrder.total,
      snapToken,
      snapRedirectUrl,
      accessToken,
      createdAt: order.createdOrder.createdAt.toISOString(),
    };
  }

  private normalizeAndValidateInvoiceNo(invoiceNo: string): string {
    const normalized = invoiceNo.trim().toUpperCase();
    if (!/^LG-\d{6}-[A-Z0-9]{6}$/.test(normalized)) {
      throw new BadRequestException(
        'Format nomor invoice tidak valid (harus LG-YYMMDD-XXXXXX)',
      );
    }
    return normalized;
  }

  private async resolveItemMetadata(
    items: { productId: number; variantId: number }[],
  ) {
    const productIds = [...new Set(items.map((i) => i.productId))];
    const variantIds = [...new Set(items.map((i) => i.variantId))];

    const [products, variants] = await Promise.all([
      this.prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, slug: true },
      }),
      this.prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, name: true },
      }),
    ]);

    return {
      productMap: new Map(products.map((p) => [p.id, p])),
      variantMap: new Map(variants.map((v) => [v.id, v])),
    };
  }

  async getInvoiceStatus(invoiceNo: string) {
    const normalized = this.normalizeAndValidateInvoiceNo(invoiceNo);
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalized },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Invoice tidak ditemukan');
    }

    const { productMap, variantMap } = await this.resolveItemMetadata(
      order.items,
    );

    return {
      invoiceNo: order.invoiceNo,
      orderType: order.orderType,
      subtotal: order.subtotal,
      discount: order.discount,
      total: order.total,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      deliveredAt: order.deliveredAt?.toISOString() ?? null,
      completedAt: order.completedAt?.toISOString() ?? null,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: productMap.get(item.productId)?.name ?? 'Produk Digital',
        productSlug: productMap.get(item.productId)?.slug ?? '',
        variantName: variantMap.get(item.variantId)?.name ?? 'Varian',
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      })),
    };
  }

  async getPublicOrderStatus(invoiceNo: string) {
    const normalized = this.normalizeAndValidateInvoiceNo(invoiceNo);
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalized },
      include: {
        items: true,
        payments: {
          orderBy: { id: 'desc' },
          take: 1,
          select: { snapToken: true, paymentType: true, transactionStatus: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Invoice tidak ditemukan');
    }

    const { productMap, variantMap } = await this.resolveItemMetadata(
      order.items,
    );

    let orderStatus = order.status;
    let deliveredAt = order.deliveredAt;
    let releaseAt = order.releaseAt;
    let completedAt = order.completedAt;
    let snapToken = order.payments[0]?.snapToken ?? null;

    if (
      orderStatus === OrderStatus.PENDING_PAYMENT &&
      order.total > 0 &&
      this.midtransService?.isConfigured()
    ) {
      if (!snapToken) {
        const snap = await this.midtransService.createSnapTransaction({
          invoiceNo: order.invoiceNo,
          grossAmount: order.total,
          buyerName: order.buyerName,
          buyerEmail: order.buyerEmail,
          buyerPhone: order.buyerPhone,
          items: order.items.map((item) => ({
            id: `VAR-${item.variantId}`,
            name: productMap.get(item.productId)?.name ?? 'Produk Digital',
            price: item.unitPrice,
            quantity: item.qty,
          })),
          discount: order.discount,
        });

        if (snap.snapToken) {
          snapToken = snap.snapToken;
          await this.prisma.payment.updateMany({
            where: { orderId: order.id },
            data: { snapToken },
          });
        }
      } else if (typeof this.midtransService.getTransactionStatus === 'function') {
        const remote = await this.midtransService.getTransactionStatus(
          order.invoiceNo,
        );
        if (remote && remote.grossAmount === order.total) {
          const outcome = await this.applyMidtransStatusTransition(
            order.id,
            order.invoiceNo,
            {
              transactionStatus: remote.transactionStatus,
              fraudStatus: remote.fraudStatus,
              paymentType: remote.paymentType,
              transactionId: remote.transactionId,
              rawPayload: remote.rawPayload as Prisma.InputJsonValue,
            },
          );
          if (outcome.status !== OrderStatus.PENDING_PAYMENT) {
            const refreshed = await this.prisma.order.findUnique({
              where: { id: order.id },
              select: {
                status: true,
                deliveredAt: true,
                releaseAt: true,
                completedAt: true,
              },
            });
            if (refreshed) {
              orderStatus = refreshed.status;
              deliveredAt = refreshed.deliveredAt;
              releaseAt = refreshed.releaseAt;
              completedAt = refreshed.completedAt;
            }
          }
        }
      }
    }

    return {
      id: order.id,
      invoiceNo: order.invoiceNo,
      orderType: order.orderType,
      buyerName: order.buyerName,
      subtotal: order.subtotal,
      discount: order.discount,
      total: order.total,
      status: orderStatus,
      snapToken,
      snapRedirectUrl: snapToken
        ? (this.midtransService?.getSnapRedirectUrl?.(snapToken) ?? null)
        : null,
      createdAt: order.createdAt.toISOString(),
      deliveredAt: deliveredAt?.toISOString() ?? null,
      releaseAt: releaseAt?.toISOString() ?? null,
      completedAt: completedAt?.toISOString() ?? null,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: productMap.get(item.productId)?.name ?? 'Produk Digital',
        productSlug: productMap.get(item.productId)?.slug ?? '',
        variantName: variantMap.get(item.variantId)?.name ?? 'Varian',
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
      })),
    };
  }

  private async releaseOrderFailureOrExpiry(
    orderId: number,
    invoiceNo: string,
    targetStatus: typeof OrderStatus.EXPIRED | typeof OrderStatus.FAILED,
    paymentMeta: {
      transactionStatus: string;
      paymentType?: string;
      transactionId?: string;
      rawPayload?: Prisma.InputJsonValue;
    },
  ) {
    const items = await this.prisma.orderItem.findMany({
      where: { orderId },
      select: { id: true },
    });
    const itemIds = items.map((i) => i.id);

    await this.prisma.$transaction(async (tx) => {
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

      await tx.order.update({
        where: { id: orderId },
        data: { status: targetStatus },
      });

      await tx.payment.updateMany({
        where: { orderId },
        data: {
          transactionStatus: paymentMeta.transactionStatus,
          ...(paymentMeta.paymentType ? { paymentType: paymentMeta.paymentType } : {}),
          ...(paymentMeta.transactionId
            ? { transactionId: paymentMeta.transactionId }
            : {}),
          ...(paymentMeta.rawPayload !== undefined
            ? { rawPayload: paymentMeta.rawPayload }
            : {}),
        },
      });
    });

    return { invoiceNo, status: targetStatus };
  }

  private async markOrderPaidAndDeliver(
    orderId: number,
    invoiceNo: string,
    paymentMeta: {
      transactionStatus: string;
      paymentType?: string;
      transactionId?: string;
      rawPayload?: Prisma.InputJsonValue;
    },
  ) {
    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.PAID },
      });

      await tx.payment.updateMany({
        where: { orderId },
        data: {
          transactionStatus: paymentMeta.transactionStatus,
          ...(paymentMeta.paymentType ? { paymentType: paymentMeta.paymentType } : {}),
          ...(paymentMeta.transactionId
            ? { transactionId: paymentMeta.transactionId }
            : {}),
          ...(paymentMeta.rawPayload !== undefined
            ? { rawPayload: paymentMeta.rawPayload }
            : {}),
        },
      });
    });

    if (this.notificationsService) {
      const paidOrder = await this.prisma.order.findUnique({
        where: { id: orderId },
        select: {
          invoiceNo: true,
          total: true,
          buyerName: true,
          buyerEmail: true,
          buyerPhone: true,
        },
      });
      if (paidOrder) {
        await this.notificationsService.notifyPaymentSuccess(paidOrder);
      }
    }

    return this.escrow.enqueueDeliverOrder(orderId, invoiceNo);
  }

  async handleMidtransWebhook(dto: MidtransWebhookDto) {
    if (!this.midtransService?.verifyWebhookSignature(dto)) {
      throw new ForbiddenException('Signature webhook Midtrans tidak valid');
    }

    const normalizedInvoice = dto.order_id.trim().toUpperCase();
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalizedInvoice },
      include: {
        payments: {
          orderBy: { id: 'desc' },
          take: 1,
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }

    const expectedGross = order.payments[0]?.grossAmount ?? order.total;
    const receivedGross = Math.round(Number(dto.gross_amount));
    if (Number.isNaN(receivedGross) || receivedGross !== expectedGross) {
      throw new BadRequestException('Nominal pembayaran Midtrans tidak sesuai');
    }

    // Idempotency guard: if order already left PENDING_PAYMENT, never re-process
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      return {
        invoiceNo: normalizedInvoice,
        status: order.status,
        idempotent: true,
      };
    }

    const result = await this.applyMidtransStatusTransition(
      order.id,
      normalizedInvoice,
      {
        transactionStatus: dto.transaction_status.toLowerCase(),
        fraudStatus: dto.fraud_status?.toLowerCase(),
        paymentType: dto.payment_type,
        transactionId: dto.transaction_id,
        rawPayload: dto as unknown as Prisma.InputJsonValue,
      },
    );
    return { ...result, idempotent: false };
  }

  private async applyMidtransStatusTransition(
    orderId: number,
    invoiceNo: string,
    payload: {
      transactionStatus: string;
      fraudStatus?: string;
      paymentType?: string;
      transactionId?: string;
      rawPayload?: Prisma.InputJsonValue;
    },
  ) {
    const txStatus = payload.transactionStatus;
    const fraudStatus = payload.fraudStatus;

    let mappedAction: 'PAID' | 'FAILED' | 'EXPIRED' | 'PENDING' = 'PENDING';
    if (
      txStatus === 'settlement' ||
      (txStatus === 'capture' && fraudStatus !== 'challenge')
    ) {
      mappedAction = 'PAID';
    } else if (
      txStatus === 'deny' ||
      txStatus === 'cancel' ||
      txStatus === 'failure'
    ) {
      mappedAction = 'FAILED';
    } else if (txStatus === 'expire') {
      mappedAction = 'EXPIRED';
    }

    if (mappedAction === 'PAID') {
      return this.markOrderPaidAndDeliver(orderId, invoiceNo, {
        transactionStatus: txStatus,
        paymentType: payload.paymentType,
        transactionId: payload.transactionId,
        rawPayload: payload.rawPayload,
      });
    }

    if (mappedAction === 'FAILED' || mappedAction === 'EXPIRED') {
      const targetStatus =
        mappedAction === 'EXPIRED' ? OrderStatus.EXPIRED : OrderStatus.FAILED;
      return this.releaseOrderFailureOrExpiry(
        orderId,
        invoiceNo,
        targetStatus,
        {
          transactionStatus: txStatus,
          paymentType: payload.paymentType,
          transactionId: payload.transactionId,
          rawPayload: payload.rawPayload,
        },
      );
    }

    await this.prisma.payment.updateMany({
      where: { orderId },
      data: {
        transactionStatus: txStatus,
        ...(payload.paymentType ? { paymentType: payload.paymentType } : {}),
        ...(payload.transactionId
          ? { transactionId: payload.transactionId }
          : {}),
        ...(payload.rawPayload !== undefined
          ? { rawPayload: payload.rawPayload }
          : {}),
      },
    });

    return {
      invoiceNo,
      status: OrderStatus.PENDING_PAYMENT,
    };
  }

  async getOrderDelivery(invoiceNo: string, token?: string) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token akses pesanan diperlukan');
    }

    const normalized = this.normalizeAndValidateInvoiceNo(invoiceNo);
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalized },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Invoice tidak ditemukan');
    }

    if (this.hashToken(token) !== order.accessTokenHash) {
      throw new ForbiddenException('Token akses pesanan tidak valid');
    }

    if (
      order.status === OrderStatus.PENDING_PAYMENT ||
      order.status === OrderStatus.FAILED ||
      order.status === OrderStatus.EXPIRED
    ) {
      throw new BadRequestException(
        'Kode produk hanya tersedia setelah pembayaran berhasil',
      );
    }

    const itemIds = order.items.map((i) => i.id);
    const [{ productMap, variantMap }, stocks, reviews] = await Promise.all([
      this.resolveItemMetadata(order.items),
      this.prisma.stockItem.findMany({
        where: { orderItemId: { in: itemIds } },
        select: { id: true, orderItemId: true, codeEncrypted: true },
      }),
      this.prisma.review.findMany({
        where: { orderItemId: { in: itemIds } },
        select: { orderItemId: true },
      }),
    ]);

    const reviewedSet = new Set(reviews.map((r) => r.orderItemId));

    return {
      id: order.id,
      invoiceNo: order.invoiceNo,
      buyerName: order.buyerName,
      buyerEmail: order.buyerEmail,
      subtotal: order.subtotal,
      discount: order.discount,
      total: order.total,
      status: order.status,
      deliveredAt: order.deliveredAt?.toISOString() ?? null,
      releaseAt: order.releaseAt?.toISOString() ?? null,
      completedAt: order.completedAt?.toISOString() ?? null,
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: productMap.get(item.productId)?.name ?? 'Produk Digital',
        productSlug: productMap.get(item.productId)?.slug ?? '',
        variantName: variantMap.get(item.variantId)?.name ?? 'Varian',
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        warrantyUntil: item.warrantyUntil?.toISOString() ?? null,
        hasReview: reviewedSet.has(item.id),
        codes: stocks
          .filter((s) => s.orderItemId === item.id)
          .map((s) =>
            decryptStockCode(s.codeEncrypted, this.stockEncryptionKey),
          ),
      })),
    };
  }

  async confirmOrderComplete(invoiceNo: string, token?: string) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token akses pesanan diperlukan');
    }

    const normalized = invoiceNo.trim().toUpperCase();
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalized },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    if (this.hashToken(token) !== order.accessTokenHash) {
      throw new ForbiddenException('Token akses pesanan tidak valid');
    }

    return this.escrow.confirmOrderDelivered(order);
  }

  async submitOrderReview(
    invoiceNo: string,
    token: string | undefined,
    dto: SubmitReviewDto,
  ) {
    if (!token?.trim()) {
      throw new ForbiddenException('Token akses pesanan diperlukan');
    }

    const normalized = invoiceNo.trim().toUpperCase();
    const order = await this.prisma.order.findUnique({
      where: { invoiceNo: normalized },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    if (this.hashToken(token) !== order.accessTokenHash) {
      throw new ForbiddenException('Token akses pesanan tidak valid');
    }
    if (order.status !== OrderStatus.COMPLETED) {
      throw new BadRequestException(
        'Konfirmasi pesanan diterima terlebih dahulu sebelum memberi ulasan',
      );
    }

    const targetItem = order.items.find((i) => i.id === dto.orderItemId);
    if (!targetItem) {
      throw new NotFoundException('Item pesanan tidak ditemukan');
    }

    const existing = await this.prisma.review.findUnique({
      where: { orderItemId: targetItem.id },
    });
    if (existing) {
      throw new ConflictException('Ulasan untuk item ini sudah dikirim');
    }

    const reviewResult = await this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          productId: targetItem.productId,
          orderItemId: targetItem.id,
          buyerName: order.buyerName,
          rating: dto.rating,
          body: dto.body.trim(),
          status: ReviewStatus.PUBLISHED,
        },
      });

      const stats = await tx.review.aggregate({
        where: {
          productId: targetItem.productId,
          status: ReviewStatus.PUBLISHED,
        },
        _avg: { rating: true },
        _count: { id: true },
      });

      await tx.product.update({
        where: { id: targetItem.productId },
        data: {
          ratingAvg: Number((stats._avg.rating ?? 0).toFixed(2)),
          reviewCount: stats._count.id,
        },
      });

      return review;
    });
    await this.redis?.delByPattern(`${CATALOG_CACHE_PREFIX}*`);
    return reviewResult;
  }
}
