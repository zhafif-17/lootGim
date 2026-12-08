import {
  ClaimStatus,
  EscrowStatus,
  LedgerType,
  OrderStatus,
} from '@prisma/client';
import { createHash } from 'crypto';
import { ClaimsService } from './claims.service';

describe('ClaimsService (Task 2.13 Garansi, Mediasi & Refund)', () => {
  const rawToken = 'buyer-token-213';
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');

  function createHarness() {
    const tx = {
      claim: {
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      claimMessage: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },
      order: {
        update: jest.fn(),
      },
      orderItem: {
        update: jest.fn(),
      },
      seller: {
        update: jest.fn(),
      },
      ledgerEntry: {
        create: jest.fn(),
      },
      refund: {
        create: jest.fn(),
      },
    };

    const prisma = {
      order: {
        findUnique: jest.fn(),
      },
      product: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      productVariant: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      seller: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      claim: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      claimMessage: {
        findFirst: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<unknown>) =>
        cb(tx),
      ),
    };

    const configService = {
      get: jest.fn(() => 'dev-access-secret'),
    };

    const midtransService = {
      refundTransaction: jest.fn().mockResolvedValue({
        attempted: true,
        status: 'PROCESSED',
        rawStatusCode: 200,
        message: 'Success',
      }),
    };

    const escrowService = {
      cancelAutoRelease: jest.fn().mockResolvedValue(undefined),
      scheduleAutoRelease: jest.fn().mockResolvedValue(undefined),
    };

    const service = new ClaimsService(
      prisma as any,
      configService as any,
      midtransService as any,
      escrowService as any,
    );

    return { service, prisma, tx, midtransService, escrowService };
  }

  it('rejects claim outside warranty window and pauses auto-release on valid claim', async () => {
    const { service, prisma, tx, escrowService } = createHarness();
    const now = new Date();
    const pastDeadline = new Date(now.getTime() - 3600 * 1000);

    // 1. Expired warranty rejected
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 10,
      invoiceNo: 'LG-261208-AAA111',
      accessTokenHash: tokenHash,
      status: OrderStatus.DELIVERED,
      deliveredAt: new Date(now.getTime() - 10 * 24 * 3600 * 1000),
      buyerEmail: 'buyer@example.com',
      items: [
        {
          id: 50,
          productId: 5,
          warrantyUntil: pastDeadline,
          escrowStatus: EscrowStatus.HELD,
        },
      ],
    });
    prisma.product.findUnique.mockResolvedValueOnce({ id: 5, warrantyDays: 7 });

    await expect(
      service.openClaim('LG-261208-AAA111', rawToken, {
        orderItemId: 50,
        reason: 'Kode lisensi tidak bisa diaktifkan oleh akun pembeli.',
      }),
    ).rejects.toThrow('Masa garansi');

    // 2. Active warranty opens claim, stores previousStatus, pauses BullMQ auto-release
    const futureDeadline = new Date(now.getTime() + 5 * 24 * 3600 * 1000);
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 10,
      invoiceNo: 'LG-261208-AAA111',
      accessTokenHash: tokenHash,
      status: OrderStatus.DELIVERED,
      deliveredAt: now,
      buyerEmail: 'buyer@example.com',
      items: [
        {
          id: 50,
          productId: 5,
          warrantyUntil: futureDeadline,
          escrowStatus: EscrowStatus.HELD,
        },
      ],
    });
    prisma.product.findUnique.mockResolvedValueOnce({ id: 5, warrantyDays: 7 });
    tx.claim.create.mockResolvedValueOnce({ id: 301 });
    prisma.claim.findMany.mockResolvedValueOnce([
      {
        id: 301,
        orderItemId: 50,
        buyerEmail: 'buyer@example.com',
        reason: 'Kode lisensi invalid saat ditukarkan pembeli.',
        status: ClaimStatus.OPEN,
        previousStatus: OrderStatus.DELIVERED,
        resolvedNote: null,
        createdAt: now,
        updatedAt: now,
        orderItem: {
          id: 50,
          orderId: 10,
          productId: 5,
          variantId: 9,
          sellerId: 2,
          qty: 1,
          lineTotal: 50000,
          sellerEarning: 47500,
          escrowStatus: EscrowStatus.HELD,
          order: {
            id: 10,
            invoiceNo: 'LG-261208-AAA111',
            buyerName: 'Budi',
            buyerEmail: 'buyer@example.com',
            status: OrderStatus.DISPUTED,
            total: 50000,
          },
        },
        messages: [],
      },
    ]);

    const opened = await service.openClaim('LG-261208-AAA111', rawToken, {
      orderItemId: 50,
      reason: 'Kode lisensi invalid saat ditukarkan pembeli.',
    });

    expect(opened.status).toBe(ClaimStatus.OPEN);
    expect(tx.claim.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          previousStatus: OrderStatus.DELIVERED,
        }),
      }),
    );
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { status: OrderStatus.DISPUTED },
    });
    expect(escrowService.cancelAutoRelease).toHaveBeenCalledWith(
      'LG-261208-AAA111',
    );
  });

  it('admin RESOLVED_BUYER calls Midtrans refund, records REFUND_DEDUCT, and marks order REFUNDED', async () => {
    const { service, prisma, tx, midtransService } = createHarness();
    const now = new Date();

    prisma.claim.findUnique
      .mockResolvedValueOnce({ id: 401, status: ClaimStatus.ESCALATED })
      .mockResolvedValueOnce({
        id: 401,
        status: ClaimStatus.ESCALATED,
        previousStatus: OrderStatus.DELIVERED,
        orderItem: {
          id: 60,
          sellerId: 7,
          lineTotal: 50000,
          sellerEarning: 47500,
          escrowStatus: EscrowStatus.HELD,
          order: {
            id: 20,
            invoiceNo: 'LG-261208-REF20',
            total: 50000,
            releaseAt: null,
            items: [{ id: 60, escrowStatus: EscrowStatus.HELD }],
            refunds: [],
          },
        },
      });
    prisma.claim.findMany.mockResolvedValueOnce([
      {
        id: 401,
        orderItemId: 60,
        buyerEmail: 'buyer@example.com',
        reason: 'Kode error terus menerus.',
        status: ClaimStatus.RESOLVED_BUYER,
        previousStatus: OrderStatus.DELIVERED,
        resolvedNote: 'Bukti valid',
        createdAt: now,
        updatedAt: now,
        orderItem: {
          id: 60,
          orderId: 20,
          productId: 5,
          variantId: 9,
          sellerId: 7,
          qty: 1,
          lineTotal: 50000,
          sellerEarning: 47500,
          escrowStatus: EscrowStatus.REFUNDED,
          order: {
            id: 20,
            invoiceNo: 'LG-261208-REF20',
            buyerName: 'Siti',
            buyerEmail: 'buyer@example.com',
            status: OrderStatus.REFUNDED,
            total: 50000,
          },
        },
        messages: [],
      },
    ]);

    const res = await service.decideByAdmin(401, {
      decision: 'RESOLVED_BUYER',
      resolvedNote: 'Bukti valid',
    });

    expect(res.status).toBe(ClaimStatus.RESOLVED_BUYER);
    expect(midtransService.refundTransaction).toHaveBeenCalledWith(
      'LG-261208-REF20',
      50000,
      'Bukti valid',
    );
    expect(tx.seller.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { balanceHeld: { decrement: 47500 } },
    });
    expect(tx.ledgerEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: LedgerType.REFUND_DEDUCT,
          amount: 47500,
        }),
      }),
    );
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: 20 },
      data: { status: OrderStatus.REFUNDED },
    });
  });

  it('admin RESOLVED_SELLER restores order to previousStatus and reschedules auto-release', async () => {
    const { service, prisma, tx, escrowService } = createHarness();
    const now = new Date();
    const releaseAt = new Date(now.getTime() + 10 * 3600 * 1000);

    prisma.claim.findUnique
      .mockResolvedValueOnce({ id: 402, status: ClaimStatus.ESCALATED })
      .mockResolvedValueOnce({
        id: 402,
        status: ClaimStatus.ESCALATED,
        previousStatus: OrderStatus.DELIVERED,
        orderItem: {
          order: {
            id: 21,
            invoiceNo: 'LG-261208-SEL21',
            releaseAt,
          },
        },
      });
    prisma.claim.findMany.mockResolvedValueOnce([
      {
        id: 402,
        orderItemId: 61,
        buyerEmail: 'buyer@example.com',
        reason: 'Pembeli salah pilih region akun.',
        status: ClaimStatus.RESOLVED_SELLER,
        previousStatus: OrderStatus.DELIVERED,
        resolvedNote: 'Kode berfungsi normal sesuai deskripsi',
        createdAt: now,
        updatedAt: now,
        orderItem: {
          id: 61,
          orderId: 21,
          productId: 5,
          variantId: 9,
          sellerId: 7,
          qty: 1,
          lineTotal: 50000,
          sellerEarning: 47500,
          escrowStatus: EscrowStatus.HELD,
          order: {
            id: 21,
            invoiceNo: 'LG-261208-SEL21',
            buyerName: 'Doni',
            buyerEmail: 'buyer@example.com',
            status: OrderStatus.DELIVERED,
            total: 50000,
          },
        },
        messages: [],
      },
    ]);

    const res = await service.decideByAdmin(402, {
      decision: 'RESOLVED_SELLER',
      resolvedNote: 'Kode berfungsi normal sesuai deskripsi',
    });

    expect(res.status).toBe(ClaimStatus.RESOLVED_SELLER);
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: 21 },
      data: { status: OrderStatus.DELIVERED },
    });
    expect(escrowService.scheduleAutoRelease).toHaveBeenCalledWith(
      21,
      'LG-261208-SEL21',
      expect.any(Number),
    );
  });
});
