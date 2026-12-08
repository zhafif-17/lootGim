import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ClaimStatus,
  EscrowStatus,
  LedgerType,
  OrderStatus,
  ProductStatus,
  StockStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SellerOrdersQueryDto } from './dto/seller-dashboard.dto';

const OMZET_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.COMPLETED,
  OrderStatus.DISPUTED,
];

const ACTIVE_ORDER_COUNT_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.DELIVERED,
  OrderStatus.COMPLETED,
  OrderStatus.DISPUTED,
];

const HELD_BALANCE_ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.DISPUTED,
];

const SUCCESS_DELIVERY_STATUSES: OrderStatus[] = [
  OrderStatus.DELIVERED,
  OrderStatus.COMPLETED,
];

const WIB_OFFSET_MS = 7 * 3600 * 1000;

@Injectable()
export class SellerDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private async getSellerOrThrow(userId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { userId },
      select: {
        id: true,
        storeName: true,
        slug: true,
        status: true,
        verifiedBadge: true,
      },
    });
    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }
    return seller;
  }

  private getWibDateBoundaries(now: Date) {
    const wib = new Date(now.getTime() + WIB_OFFSET_MS);
    const todayStart = new Date(
      Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) -
        WIB_OFFSET_MS,
    );
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 3600 * 1000);
    const monthStart = new Date(
      Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), 1) - WIB_OFFSET_MS,
    );
    return { todayStart, yesterdayStart, monthStart };
  }

  private async resolveItemMetadata(
    items: { productId: number; variantId: number }[],
  ) {
    if (items.length === 0) {
      return {
        productMap: new Map<number, { id: number; name: string; slug: string }>(),
        variantMap: new Map<number, { id: number; name: string }>(),
      };
    }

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

  private mapSellerOrders(
    orders: {
      id: number;
      invoiceNo: string;
      status: OrderStatus;
      buyerName: string;
      createdAt: Date;
      deliveredAt: Date | null;
      releaseAt: Date | null;
      completedAt: Date | null;
      items: {
        id: number;
        productId: number;
        variantId: number;
        qty: number;
        unitPrice: number;
        lineTotal: number;
        platformFee: number;
        affiliateFee: number;
        sellerEarning: number;
        escrowStatus: EscrowStatus;
        warrantyUntil: Date | null;
      }[];
    }[],
    productMap: Map<number, { id: number; name: string; slug: string }>,
    variantMap: Map<number, { id: number; name: string }>,
  ) {
    return orders.map((order) => {
      const mappedItems = order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: productMap.get(item.productId)?.name ?? 'Produk Digital',
        productSlug: productMap.get(item.productId)?.slug ?? '',
        variantId: item.variantId,
        variantName: variantMap.get(item.variantId)?.name ?? 'Varian',
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        platformFee: item.platformFee,
        affiliateFee: item.affiliateFee,
        sellerEarning: item.sellerEarning,
        escrowStatus: item.escrowStatus,
        warrantyUntil: item.warrantyUntil?.toISOString() ?? null,
      }));

      const subtotal = mappedItems.reduce((sum, i) => sum + i.lineTotal, 0);
      const platformFee = mappedItems.reduce(
        (sum, i) => sum + i.platformFee,
        0,
      );
      const affiliateFee = mappedItems.reduce(
        (sum, i) => sum + i.affiliateFee,
        0,
      );
      const sellerEarning = mappedItems.reduce(
        (sum, i) => sum + i.sellerEarning,
        0,
      );

      return {
        id: order.id,
        invoiceNo: order.invoiceNo,
        status: order.status,
        buyerName: order.buyerName,
        subtotal,
        platformFee,
        affiliateFee,
        sellerEarning,
        createdAt: order.createdAt.toISOString(),
        deliveredAt: order.deliveredAt?.toISOString() ?? null,
        releaseAt: order.releaseAt?.toISOString() ?? null,
        completedAt: order.completedAt?.toISOString() ?? null,
        items: mappedItems,
      };
    });
  }

  async getDashboard(userId: number) {
    const seller = await this.getSellerOrThrow(userId);
    const now = new Date();
    const { todayStart, yesterdayStart, monthStart } =
      this.getWibDateBoundaries(now);

    const [
      sellerOrderItems,
      ledgerEntries,
      recentOrdersRaw,
      sellerProducts,
      openClaimsCount,
    ] = await Promise.all([
      this.prisma.orderItem.findMany({
        where: { sellerId: seller.id },
        select: {
          orderId: true,
          lineTotal: true,
          platformFee: true,
          affiliateFee: true,
          sellerEarning: true,
          escrowStatus: true,
          order: {
            select: {
              status: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.ledgerEntry.findMany({
        where: { sellerId: seller.id },
        select: {
          type: true,
          amount: true,
        },
      }),
      this.prisma.order.findMany({
        where: {
          items: { some: { sellerId: seller.id } },
          status: { not: OrderStatus.PENDING_PAYMENT },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          invoiceNo: true,
          status: true,
          buyerName: true,
          createdAt: true,
          deliveredAt: true,
          releaseAt: true,
          completedAt: true,
          items: {
            where: { sellerId: seller.id },
            select: {
              id: true,
              productId: true,
              variantId: true,
              qty: true,
              unitPrice: true,
              lineTotal: true,
              platformFee: true,
              affiliateFee: true,
              sellerEarning: true,
              escrowStatus: true,
              warrantyUntil: true,
            },
          },
        },
      }),
      this.prisma.product.findMany({
        where: {
          sellerId: seller.id,
          status: { in: [ProductStatus.ACTIVE, ProductStatus.DRAFT] },
        },
        select: {
          id: true,
          name: true,
          ratingAvg: true,
          reviewCount: true,
          soldCount: true,
          variants: {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              _count: {
                select: {
                  stock: { where: { status: StockStatus.AVAILABLE } },
                },
              },
            },
          },
        },
      }),
      this.prisma.claim.count({
        where: {
          orderItem: { sellerId: seller.id },
          status: {
            in: [ClaimStatus.OPEN, ClaimStatus.RESPONDED, ClaimStatus.ESCALATED],
          },
        },
      }),
    ]);

    const todayOrderIds = new Set<number>();
    const yesterdayOrderIds = new Set<number>();
    const monthOrderIds = new Set<number>();
    const successfulOrderIds = new Set<number>();
    const processedOrderIds = new Set<number>();

    let omzetToday = 0;
    let omzetThisMonth = 0;
    let omzetTotal = 0;
    let heldBalance = 0;
    let releasedNetEarning = 0;

    for (const item of sellerOrderItems) {
      const orderStatus = item.order.status;
      const createdAt = item.order.createdAt;

      if (ACTIVE_ORDER_COUNT_STATUSES.includes(orderStatus)) {
        processedOrderIds.add(item.orderId);
        if (createdAt >= todayStart) {
          todayOrderIds.add(item.orderId);
        } else if (createdAt >= yesterdayStart && createdAt < todayStart) {
          yesterdayOrderIds.add(item.orderId);
        }
        if (createdAt >= monthStart) {
          monthOrderIds.add(item.orderId);
        }
      }

      if (SUCCESS_DELIVERY_STATUSES.includes(orderStatus)) {
        successfulOrderIds.add(item.orderId);
      } else if (orderStatus === OrderStatus.FAILED) {
        processedOrderIds.add(item.orderId);
      }

      // PRD: Omzet dihitung dari pesanan DELIVERED, COMPLETED, dan DISPUTED (tidak termasuk REFUNDED)
      if (
        OMZET_ORDER_STATUSES.includes(orderStatus) &&
        item.escrowStatus !== EscrowStatus.REFUNDED
      ) {
        omzetTotal += item.lineTotal;
        if (createdAt >= monthStart) {
          omzetThisMonth += item.lineTotal;
        }
        if (createdAt >= todayStart) {
          omzetToday += item.lineTotal;
        }
      }

      // PRD: Saldo tertahan adalah pendapatan bersih dari DELIVERED atau DISPUTED
      if (
        HELD_BALANCE_ORDER_STATUSES.includes(orderStatus) &&
        item.escrowStatus === EscrowStatus.HELD
      ) {
        heldBalance += item.sellerEarning;
      }

      // PRD: Saldo tersedia berasal dari pesanan COMPLETED yang telah dilepas
      if (
        orderStatus === OrderStatus.COMPLETED &&
        item.escrowStatus === EscrowStatus.RELEASED
      ) {
        releasedNetEarning += item.sellerEarning;
      }
    }

    let withdrawRequested = 0;
    let withdrawRejected = 0;
    for (const entry of ledgerEntries) {
      if (entry.type === LedgerType.WITHDRAW_REQUEST) {
        withdrawRequested += entry.amount;
      } else if (entry.type === LedgerType.WITHDRAW_REJECTED) {
        withdrawRejected += entry.amount;
      }
    }

    const netWithdrawn = Math.max(0, withdrawRequested - withdrawRejected);
    const availableBalance = Math.max(0, releasedNetEarning - netWithdrawn);

    const recentItemsFlat = recentOrdersRaw.flatMap((o) => o.items);
    const { productMap, variantMap } =
      await this.resolveItemMetadata(recentItemsFlat);
    const recentOrders = this.mapSellerOrders(
      recentOrdersRaw,
      productMap,
      variantMap,
    );

    const lowStockAlerts = sellerProducts
      .filter((p) => p.variants.some((v) => v._count.stock < 15))
      .map((p) => {
        const minStock =
          p.variants.length > 0
            ? Math.min(...p.variants.map((v) => v._count.stock))
            : 0;
        return {
          productId: p.id,
          productName: p.name,
          minStock,
        };
      })
      .sort((a, b) => a.minStock - b.minStock)
      .slice(0, 5);

    const ratedProducts = sellerProducts.filter((p) => p.reviewCount > 0);
    const totalReviews = ratedProducts.reduce(
      (sum, p) => sum + p.reviewCount,
      0,
    );
    const weightedRating =
      totalReviews > 0
        ? ratedProducts.reduce(
            (sum, p) => sum + Number(p.ratingAvg) * p.reviewCount,
            0,
          ) / totalReviews
        : 0;
    const totalSold = sellerProducts.reduce((sum, p) => sum + p.soldCount, 0);

    const deliverySuccessRate =
      processedOrderIds.size > 0
        ? Number(
            (
              (successfulOrderIds.size / processedOrderIds.size) *
              100
            ).toFixed(1),
          )
        : null;

    return {
      seller,
      metrics: {
        ordersToday: todayOrderIds.size,
        ordersYesterday: yesterdayOrderIds.size,
        ordersThisMonth: monthOrderIds.size,
        successfulTransactionsCount: successfulOrderIds.size,
        omzetToday,
        omzetThisMonth,
        omzetTotal,
        heldBalance,
        availableBalance,
      },
      recentOrders,
      lowStockAlerts,
      storeHealth: {
        ratingAvg: Number(weightedRating.toFixed(1)),
        reviewCount: totalReviews,
        totalSold,
        deliverySuccessRate,
        openClaimsCount,
      },
    };
  }

  async listSellerOrders(userId: number, query: SellerOrdersQueryDto) {
    const seller = await this.getSellerOrThrow(userId);
    const page = query.page ?? 1;
    const take = query.take ?? 20;

    let statusFilter: OrderStatus | undefined;
    const normalizedStatus = query.status?.trim().toUpperCase();
    if (normalizedStatus && normalizedStatus !== 'ALL') {
      if (!Object.values(OrderStatus).includes(normalizedStatus as OrderStatus)) {
        throw new BadRequestException('Status filter pesanan tidak valid');
      }
      statusFilter = normalizedStatus as OrderStatus;
    }

    const where = {
      items: { some: { sellerId: seller.id } },
      ...(statusFilter ? { status: statusFilter } : {}),
    };

    const [ordersRaw, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * take,
        take,
        select: {
          id: true,
          invoiceNo: true,
          status: true,
          buyerName: true,
          createdAt: true,
          deliveredAt: true,
          releaseAt: true,
          completedAt: true,
          items: {
            where: { sellerId: seller.id },
            select: {
              id: true,
              productId: true,
              variantId: true,
              qty: true,
              unitPrice: true,
              lineTotal: true,
              platformFee: true,
              affiliateFee: true,
              sellerEarning: true,
              escrowStatus: true,
              warrantyUntil: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    const { productMap, variantMap } = await this.resolveItemMetadata(
      ordersRaw.flatMap((o) => o.items),
    );

    return {
      items: this.mapSellerOrders(ordersRaw, productMap, variantMap),
      total,
      page,
      take,
    };
  }
}
