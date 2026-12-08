import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  EscrowStatus,
  LedgerType,
  OrderStatus,
  SellerStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SellerDashboardService } from './seller-dashboard.service';

describe('SellerDashboardService', () => {
  let service: SellerDashboardService;

  const mockPrisma = {
    seller: {
      findUnique: jest.fn(),
    },
    orderItem: {
      findMany: jest.fn(),
    },
    ledgerEntry: {
      findMany: jest.fn(),
    },
    order: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
    },
    productVariant: {
      findMany: jest.fn(),
    },
    claim: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.useFakeTimers();
    // 2026-12-08T14:00:00Z = 2026-12-08 21:00 WIB
    jest.setSystemTime(new Date('2026-12-08T14:00:00.000Z'));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellerDashboardService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SellerDashboardService>(SellerDashboardService);
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('throws NotFoundException when seller profile does not exist', async () => {
    mockPrisma.seller.findUnique.mockResolvedValue(null);
    await expect(service.getDashboard(99)).rejects.toThrow(NotFoundException);
  });

  it('computes omzet, heldBalance, availableBalance (with withdrawals), and storeHealth accurately', async () => {
    mockPrisma.seller.findUnique.mockResolvedValue({
      id: 10,
      storeName: 'Toko Loot',
      slug: 'toko-loot',
      status: SellerStatus.VERIFIED,
      verifiedBadge: true,
    });

    mockPrisma.orderItem.findMany.mockResolvedValue([
      // 1. Today DELIVERED (counts in today/month/omzet/held)
      {
        orderId: 101,
        lineTotal: 100000,
        platformFee: 5000,
        affiliateFee: 10000,
        sellerEarning: 85000,
        escrowStatus: EscrowStatus.HELD,
        order: {
          status: OrderStatus.DELIVERED,
          createdAt: new Date('2026-12-08T10:00:00.000Z'),
        },
      },
      // 2. Same order 101 second item COMPLETED? Suppose order 102 DISPUTED today
      {
        orderId: 102,
        lineTotal: 50000,
        platformFee: 2500,
        affiliateFee: 0,
        sellerEarning: 47500,
        escrowStatus: EscrowStatus.HELD,
        order: {
          status: OrderStatus.DISPUTED,
          createdAt: new Date('2026-12-08T08:00:00.000Z'),
        },
      },
      // 3. Yesterday COMPLETED (counts in month/omzet/available)
      {
        orderId: 103,
        lineTotal: 200000,
        platformFee: 10000,
        affiliateFee: 20000,
        sellerEarning: 170000,
        escrowStatus: EscrowStatus.RELEASED,
        order: {
          status: OrderStatus.COMPLETED,
          createdAt: new Date('2026-12-07T08:00:00.000Z'),
        },
      },
      // 4. REFUNDED (excluded from omzet, held, and available)
      {
        orderId: 104,
        lineTotal: 80000,
        platformFee: 4000,
        affiliateFee: 0,
        sellerEarning: 76000,
        escrowStatus: EscrowStatus.REFUNDED,
        order: {
          status: OrderStatus.REFUNDED,
          createdAt: new Date('2026-12-08T09:00:00.000Z'),
        },
      },
      // 5. PENDING_PAYMENT (excluded)
      {
        orderId: 105,
        lineTotal: 40000,
        platformFee: 2000,
        affiliateFee: 0,
        sellerEarning: 38000,
        escrowStatus: EscrowStatus.NONE,
        order: {
          status: OrderStatus.PENDING_PAYMENT,
          createdAt: new Date('2026-12-08T09:30:00.000Z'),
        },
      },
    ]);

    mockPrisma.ledgerEntry.findMany.mockResolvedValue([
      { type: LedgerType.WITHDRAW_REQUEST, amount: 70000 },
      { type: LedgerType.WITHDRAW_REJECTED, amount: 20000 },
    ]);

    mockPrisma.order.findMany.mockResolvedValue([]);
    mockPrisma.product.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Produk A',
        ratingAvg: 4.5,
        reviewCount: 4,
        soldCount: 10,
        variants: [
          {
            id: 11,
            name: 'Standar',
            _count: { stock: 5 },
          },
        ],
      },
    ]);
    mockPrisma.claim.count.mockResolvedValue(1);

    const res = await service.getDashboard(7);

    expect(res.seller.storeName).toBe('Toko Loot');
    expect(res.metrics.ordersToday).toBe(2);
    expect(res.metrics.ordersYesterday).toBe(1);
    expect(res.metrics.ordersThisMonth).toBe(3);
    expect(res.metrics.omzetToday).toBe(150000);
    expect(res.metrics.omzetThisMonth).toBe(350000);
    expect(res.metrics.omzetTotal).toBe(350000);
    expect(res.metrics.heldBalance).toBe(132500);
    // releasedNetEarning (170000) - netWithdrawn (70000 - 20000 = 50000) = 120000
    expect(res.metrics.availableBalance).toBe(120000);
    expect(res.lowStockAlerts).toEqual([
      { productId: 1, productName: 'Produk A', minStock: 5 },
    ]);
    expect(res.storeHealth).toEqual({
      ratingAvg: 4.5,
      reviewCount: 4,
      totalSold: 10,
      deliverySuccessRate: 66.7,
      openClaimsCount: 1,
    });
  });

  it('lists seller orders with commission breakdowns and rejects invalid status', async () => {
    mockPrisma.seller.findUnique.mockResolvedValue({
      id: 10,
      storeName: 'Toko Loot',
      slug: 'toko-loot',
      status: SellerStatus.VERIFIED,
      verifiedBadge: true,
    });

    await expect(
      service.listSellerOrders(7, { status: 'INVALID_STATUS' }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.order.findMany.mockResolvedValue([
      {
        id: 201,
        invoiceNo: 'LG-261208-AAA111',
        status: OrderStatus.COMPLETED,
        buyerName: 'Budi',
        createdAt: new Date('2026-12-08T10:00:00.000Z'),
        deliveredAt: new Date('2026-12-08T10:01:00.000Z'),
        releaseAt: null,
        completedAt: new Date('2026-12-08T12:00:00.000Z'),
        items: [
          {
            id: 301,
            productId: 1,
            variantId: 11,
            qty: 1,
            unitPrice: 100000,
            lineTotal: 100000,
            platformFee: 5000,
            affiliateFee: 10000,
            sellerEarning: 85000,
            escrowStatus: EscrowStatus.RELEASED,
            warrantyUntil: null,
          },
        ],
      },
    ]);
    mockPrisma.order.count.mockResolvedValue(1);
    mockPrisma.product.findMany.mockResolvedValue([
      { id: 1, name: 'Canva Pro', slug: 'canva-pro' },
    ]);
    mockPrisma.productVariant.findMany.mockResolvedValue([
      { id: 11, name: '1 Bulan' },
    ]);

    const res = await service.listSellerOrders(7, {
      status: 'COMPLETED',
      page: 1,
      take: 20,
    });

    expect(res.total).toBe(1);
    expect(res.items[0].subtotal).toBe(100000);
    expect(res.items[0].platformFee).toBe(5000);
    expect(res.items[0].affiliateFee).toBe(10000);
    expect(res.items[0].sellerEarning).toBe(85000);
    expect(res.items[0].items[0].productName).toBe('Canva Pro');
    expect(res.items[0].items[0].variantName).toBe('1 Bulan');
  });
});
