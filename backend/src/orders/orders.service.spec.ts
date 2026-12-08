import {
  EscrowStatus,
  LedgerType,
  OrderStatus,
  ProductStatus,
  SellerStatus,
  StockStatus,
} from '@prisma/client';
import { createHash } from 'crypto';
import { encryptStockCode } from '../products/stock-crypto.util';
import { MidtransService } from './midtrans.service';
import { JOB_AUTO_RELEASE } from './orders.constants';
import { OrdersEscrowService } from './orders-escrow.service';
import { OrdersService } from './orders.service';

describe('OrdersService (Task 2.9 Checkout, Task 2.10 Midtrans & Task 2.11 Escrow/BullMQ)', () => {
  function createService(serverKey = 'SB-Mid-server-test-secret') {
    const tx = {
      productVariant: {
        findMany: jest.fn(),
      },
      voucher: {
        findFirst: jest.fn(),
      },
      order: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ id: 77 }),
      },
      stockItem: {
        findMany: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      orderItem: {
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({ id: 501 }),
      },
      product: {
        findMany: jest.fn().mockResolvedValue([{ id: 5, warrantyDays: 14 }]),
        update: jest.fn().mockResolvedValue({ id: 5 }),
      },
      seller: {
        update: jest.fn().mockResolvedValue({ id: 3 }),
      },
      ledgerEntry: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },
      refund: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },
      payment: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    const prisma = {
      voucher: {
        findFirst: jest.fn(),
      },
      order: {
        findUnique: jest.fn(),
      },
      orderItem: {
        findMany: jest.fn(),
      },
      product: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      productVariant: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      stockItem: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      review: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      payment: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<unknown>) =>
        cb(tx),
      ),
    };

    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'NODE_ENV') return 'test';
        if (key === 'ESCROW_AUTO_RELEASE_HOURS') return '48';
        if (key === 'MIDTRANS_SERVER_KEY') return serverKey;
        if (key === 'MIDTRANS_IS_PRODUCTION') return 'false';
        return undefined;
      }),
    };

    const mockAutoReleaseRemove = jest.fn().mockResolvedValue(undefined);
    const mockQueue = {
      add: jest.fn().mockResolvedValue({
        id: 'mock-job',
        waitUntilFinished: jest.fn().mockResolvedValue(undefined),
      }),
      getJob: jest.fn().mockResolvedValue({ remove: mockAutoReleaseRemove }),
    };

    const midtransService = new MidtransService(configService as any);
    jest.spyOn(midtransService, 'createSnapTransaction').mockResolvedValue({
      configured: true,
      snapToken: 'snap-tok-test',
      redirectUrl: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok-test',
    });
    const escrowService = new OrdersEscrowService(
      prisma as any,
      configService as any,
      undefined,
      undefined,
    );
    const service = new OrdersService(
      prisma as any,
      configService as any,
      undefined,
      midtransService,
      escrowService,
    );
    return {
      service,
      escrowService,
      midtransService,
      mockQueue,
      mockAutoReleaseRemove,
      prisma,
      tx,
    };
  }

  function signMidtrans(
    orderId: string,
    statusCode: string,
    grossAmount: string,
    serverKey: string,
  ) {
    return createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');
  }

  it('validates voucher case-insensitively and rejects below minOrder or expired', async () => {
    const { service, prisma } = createService();

    prisma.voucher.findFirst.mockResolvedValueOnce({
      id: 1,
      code: 'HEMAT10',
      value: 10000,
      minOrder: 50000,
      isActive: true,
      expiresAt: new Date('2099-01-01T00:00:00Z'),
    });

    const valid = await service.validateVoucher(' hemat10 ', 60000);
    expect(valid).toEqual({
      id: 1,
      code: 'HEMAT10',
      value: 10000,
      minOrder: 50000,
    });
    expect(prisma.voucher.findFirst).toHaveBeenCalledWith({
      where: { code: 'HEMAT10' },
    });

    prisma.voucher.findFirst.mockResolvedValueOnce({
      id: 1,
      code: 'HEMAT10',
      value: 10000,
      minOrder: 50000,
      isActive: true,
      expiresAt: new Date('2099-01-01T00:00:00Z'),
    });
    await expect(service.validateVoucher('HEMAT10', 30000)).rejects.toThrow(
      'Minimum pembelian',
    );

    prisma.voucher.findFirst.mockResolvedValueOnce({
      id: 2,
      code: 'EXPIRED',
      value: 10000,
      minOrder: 0,
      isActive: true,
      expiresAt: new Date('2020-01-01T00:00:00Z'),
    });
    await expect(service.validateVoucher('EXPIRED', 50000)).rejects.toThrow(
      'Voucher sudah kedaluwarsa',
    );
  });

  it('creates PENDING_PAYMENT order, clamps voucher discount to subtotal, and locks stock as RESERVED', async () => {
    const { service, tx } = createService();

    tx.productVariant.findMany.mockResolvedValueOnce([
      {
        id: 10,
        price: 50000,
        isActive: true,
        flashSales: [],
        product: {
          id: 5,
          name: 'Canva Pro 1 Bulan',
          status: ProductStatus.ACTIVE,
          category: { platformCommissionPercent: '5.00' },
          seller: { id: 3, status: SellerStatus.VERIFIED },
        },
      },
    ]);

    tx.voucher.findFirst.mockResolvedValueOnce({
      id: 9,
      code: 'PROMO40K',
      value: 40000,
      minOrder: 50000,
      isActive: true,
      expiresAt: null,
    });

    tx.order.create.mockImplementationOnce(async ({ data }: any) => ({
      id: 77,
      ...data,
      createdAt: new Date('2026-12-04T10:00:00Z'),
    }));
    tx.stockItem.findMany.mockResolvedValueOnce([{ id: 101 }, { id: 102 }]);
    tx.orderItem.create.mockResolvedValueOnce({ id: 501 });
    tx.stockItem.updateMany.mockResolvedValueOnce({ count: 2 });

    const res = await service.createOrder({
      buyerName: 'Budi Pembeli',
      buyerEmail: 'budi@example.com',
      buyerPhone: '081234567890',
      voucherCode: 'promo40k',
      items: [{ variantId: 10, qty: 2 }],
    });

    expect(res.status).toBe(OrderStatus.PENDING_PAYMENT);
    expect(res.subtotal).toBe(100000);
    expect(res.discount).toBe(40000);
    expect(res.total).toBe(60000);
    expect(res.snapToken).toBe('snap-tok-test');
    expect(res.accessToken).toHaveLength(48);
    expect(tx.stockItem.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: [101, 102] },
        status: StockStatus.AVAILABLE,
      },
      data: {
        status: StockStatus.RESERVED,
        orderItemId: 501,
      },
    });
  });

  it('rejects checkout when stock is insufficient or variant is inactive', async () => {
    const { service, tx } = createService();

    tx.productVariant.findMany.mockResolvedValueOnce([
      {
        id: 10,
        price: 50000,
        isActive: false,
        flashSales: [],
        product: {
          id: 5,
          name: 'Canva Pro',
          status: ProductStatus.ACTIVE,
          category: { platformCommissionPercent: '5.00' },
          seller: { id: 3, status: SellerStatus.VERIFIED },
        },
      },
    ]);

    await expect(
      service.createOrder({
        buyerName: 'Budi',
        buyerEmail: 'budi@example.com',
        buyerPhone: '081234567890',
        items: [{ variantId: 10, qty: 1 }],
      }),
    ).rejects.toThrow('tidak tersedia');

    tx.productVariant.findMany.mockResolvedValueOnce([
      {
        id: 10,
        price: 50000,
        isActive: true,
        flashSales: [],
        product: {
          id: 5,
          name: 'Canva Pro',
          status: ProductStatus.ACTIVE,
          category: { platformCommissionPercent: '5.00' },
          seller: { id: 3, status: SellerStatus.VERIFIED },
        },
      },
    ]);
    tx.order.create.mockResolvedValueOnce({
      id: 78,
      invoiceNo: 'LG-261204-ABCDEF',
      createdAt: new Date(),
    });
    tx.stockItem.findMany.mockResolvedValueOnce([{ id: 101 }]);

    await expect(
      service.createOrder({
        buyerName: 'Budi',
        buyerEmail: 'budi@example.com',
        buyerPhone: '081234567890',
        items: [{ variantId: 10, qty: 2 }],
      }),
    ).rejects.toThrow('Stok untuk "Canva Pro" tidak mencukupi');
  });

  it('rejects Midtrans webhook with invalid SHA-512 signature', async () => {
    const { service } = createService('SB-Mid-server-realkey');

    await expect(
      service.handleMidtransWebhook({
        order_id: 'LG-261204-AAAAAA',
        status_code: '200',
        gross_amount: '50000.00',
        signature_key: 'invalid-signature',
        transaction_status: 'settlement',
      }),
    ).rejects.toThrow('Signature webhook Midtrans tidak valid');
  });

  it('processes Midtrans settlement webhook idempotently and releases stock on expire', async () => {
    const serverKey = 'SB-Mid-server-realkey';
    const { service, prisma, tx } = createService(serverKey);
    const invoice = 'LG-261204-WBH123';
    const sig = signMidtrans(invoice, '200', '50000.00', serverKey);

    prisma.order.findUnique
      .mockResolvedValueOnce({
        id: 90,
        invoiceNo: invoice,
        total: 50000,
        status: OrderStatus.PENDING_PAYMENT,
        payments: [{ grossAmount: 50000 }],
      })
      .mockResolvedValueOnce({
        id: 90,
        invoiceNo: invoice,
        total: 50000,
        status: OrderStatus.PAID,
        items: [
          { id: 701, productId: 5, sellerId: 3, qty: 1, sellerEarning: 47500 },
        ],
      });
    tx.stockItem.findMany.mockResolvedValueOnce([{ id: 801 }]);

    const first = await service.handleMidtransWebhook({
      order_id: invoice,
      status_code: '200',
      gross_amount: '50000.00',
      signature_key: sig,
      transaction_status: 'settlement',
      payment_type: 'qris',
    });

    expect(first).toEqual({
      invoiceNo: invoice,
      status: OrderStatus.DELIVERED,
      idempotent: false,
    });
    expect(tx.seller.update).toHaveBeenCalledTimes(1);

    // Duplicate callback when order already DELIVERED -> idempotent no-op
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 90,
      invoiceNo: invoice,
      total: 50000,
      status: OrderStatus.DELIVERED,
      payments: [{ grossAmount: 50000 }],
    });

    const duplicate = await service.handleMidtransWebhook({
      order_id: invoice,
      status_code: '200',
      gross_amount: '50000.00',
      signature_key: sig,
      transaction_status: 'settlement',
      payment_type: 'qris',
    });

    expect(duplicate).toEqual({
      invoiceNo: invoice,
      status: OrderStatus.DELIVERED,
      idempotent: true,
    });
    expect(tx.seller.update).toHaveBeenCalledTimes(1);

    // Expire callback -> releases RESERVED back to AVAILABLE
    const sigExp = signMidtrans('LG-261204-EXP111', '202', '50000.00', serverKey);
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 91,
      invoiceNo: 'LG-261204-EXP111',
      total: 50000,
      status: OrderStatus.PENDING_PAYMENT,
      payments: [{ grossAmount: 50000 }],
    });
    prisma.orderItem.findMany.mockResolvedValueOnce([{ id: 702 }]);

    const expiredRes = await service.handleMidtransWebhook({
      order_id: 'LG-261204-EXP111',
      status_code: '202',
      gross_amount: '50000.00',
      signature_key: sigExp,
      transaction_status: 'expire',
    });

    expect(expiredRes).toEqual({
      invoiceNo: 'LG-261204-EXP111',
      status: OrderStatus.EXPIRED,
      idempotent: false,
    });
    expect(tx.stockItem.updateMany).toHaveBeenLastCalledWith({
      where: {
        orderItemId: { in: [702] },
        status: StockStatus.RESERVED,
      },
      data: {
        status: StockStatus.AVAILABLE,
        orderItemId: null,
      },
    });
  });

  it('delivers via BullMQ escrow service, sets SOLD/HELD/releaseAt, and schedules 48h auto-release', async () => {
    const { prisma, tx, mockQueue } = createService();
    const configService = {
      get: jest.fn((key: string) =>
        key === 'ESCROW_AUTO_RELEASE_HOURS' ? '48' : undefined,
      ),
    };
    const escrowWithQueue = new OrdersEscrowService(
      prisma as any,
      configService as any,
      undefined,
      mockQueue as any,
    );

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 95,
      invoiceNo: 'LG-261204-ESC95',
      total: 50000,
      status: OrderStatus.PAID,
      items: [
        { id: 710, productId: 5, sellerId: 3, qty: 1, sellerEarning: 47500 },
      ],
    });
    tx.stockItem.findMany.mockResolvedValueOnce([{ id: 901 }]);

    const delivered = await escrowWithQueue.executeDeliverOrder(
      95,
      'LG-261204-ESC95',
    );

    expect(delivered).toEqual({
      invoiceNo: 'LG-261204-ESC95',
      status: OrderStatus.DELIVERED,
    });
    expect(tx.stockItem.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: [901] }, status: StockStatus.RESERVED },
        data: expect.objectContaining({ status: StockStatus.SOLD }),
      }),
    );
    expect(tx.ledgerEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: LedgerType.HOLD,
          amount: 47500,
        }),
      }),
    );
    expect(mockQueue.add).toHaveBeenCalledWith(
      JOB_AUTO_RELEASE,
      { orderId: 95, invoiceNo: 'LG-261204-ESC95' },
      expect.objectContaining({
        jobId: 'auto-release-LG-261204-ESC95',
        delay: 48 * 3600 * 1000,
      }),
    );
  });

  it('marks order FAILED with pending refund if locked stock is short during delivery', async () => {
    const { escrowService, prisma, tx } = createService();

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 96,
      invoiceNo: 'LG-261204-SHORT1',
      total: 100000,
      status: OrderStatus.PAID,
      items: [
        { id: 711, productId: 5, sellerId: 3, qty: 2, sellerEarning: 95000 },
      ],
    });
    tx.stockItem.findMany.mockResolvedValueOnce([{ id: 902 }]);

    const res = await escrowService.executeDeliverOrder(96, 'LG-261204-SHORT1');

    expect(res).toEqual({
      invoiceNo: 'LG-261204-SHORT1',
      status: OrderStatus.FAILED,
    });
    expect(tx.refund.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          orderId: 96,
          amount: 100000,
          status: 'PENDING',
        }),
      }),
    );
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();
  });

  it('auto-release moves HELD escrow to RELEASED and defers when DISPUTED', async () => {
    const { prisma, tx, mockQueue } = createService();
    const configService = {
      get: jest.fn((key: string) =>
        key === 'ESCROW_AUTO_RELEASE_HOURS' ? '48' : undefined,
      ),
    };
    const escrowWithQueue = new OrdersEscrowService(
      prisma as any,
      configService as any,
      undefined,
      mockQueue as any,
    );

    // 1. Disputed order defers auto-release without releasing funds
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 97,
      invoiceNo: 'LG-261204-DSP97',
      status: OrderStatus.DISPUTED,
      items: [],
    });
    const deferred = await escrowWithQueue.executeAutoRelease(
      97,
      'LG-261204-DSP97',
    );
    expect(deferred).toEqual({
      invoiceNo: 'LG-261204-DSP97',
      status: OrderStatus.DISPUTED,
      deferred: true,
    });
    expect(mockQueue.add).toHaveBeenCalledWith(
      JOB_AUTO_RELEASE,
      { orderId: 97, invoiceNo: 'LG-261204-DSP97' },
      expect.objectContaining({ delay: 3600 * 1000 }),
    );
    expect(tx.ledgerEntry.create).not.toHaveBeenCalled();

    // 2. Delivered order releases funds to seller balanceAvailable
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 98,
      invoiceNo: 'LG-261204-REL98',
      status: OrderStatus.DELIVERED,
      items: [
        {
          id: 712,
          sellerId: 3,
          sellerEarning: 47500,
          escrowStatus: EscrowStatus.HELD,
        },
      ],
    });
    const released = await escrowWithQueue.executeAutoRelease(
      98,
      'LG-261204-REL98',
    );
    expect(released).toEqual({
      invoiceNo: 'LG-261204-REL98',
      status: OrderStatus.COMPLETED,
    });
    expect(tx.seller.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: {
        balanceHeld: { decrement: 47500 },
        balanceAvailable: { increment: 47500 },
      },
    });
    expect(tx.ledgerEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: LedgerType.RELEASE,
          amount: 47500,
        }),
      }),
    );
  });

  it('buyer confirm cancels delayed auto-release job and releases HELD escrow immediately', async () => {
    const { prisma, tx, mockQueue, mockAutoReleaseRemove } = createService();
    const configService = {
      get: jest.fn(() => '48'),
    };
    const escrowWithQueue = new OrdersEscrowService(
      prisma as any,
      configService as any,
      undefined,
      mockQueue as any,
    );
    const serviceWithQueue = new OrdersService(
      prisma as any,
      configService as any,
      undefined,
      undefined,
      escrowWithQueue,
    );

    const rawToken = 'buyer-secret-token';
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 99,
      invoiceNo: 'LG-261204-CFM99',
      status: OrderStatus.DELIVERED,
      accessTokenHash: tokenHash,
      items: [
        {
          id: 713,
          sellerId: 3,
          sellerEarning: 47500,
          escrowStatus: EscrowStatus.HELD,
        },
      ],
    });

    const res = await serviceWithQueue.confirmOrderComplete(
      'LG-261204-CFM99',
      rawToken,
    );

    expect(res).toEqual({
      invoiceNo: 'LG-261204-CFM99',
      status: OrderStatus.COMPLETED,
    });
    expect(mockQueue.getJob).toHaveBeenCalledWith(
      'auto-release-LG-261204-CFM99',
    );
    expect(mockAutoReleaseRemove).toHaveBeenCalledTimes(1);
    expect(tx.ledgerEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: LedgerType.RELEASE,
          amount: 47500,
        }),
      }),
    );
  });

  it('rejects invalid invoice format before querying DB and masks missing invoices (Task 2.12)', async () => {
    const { service, prisma } = createService();

    await expect(service.getInvoiceStatus('BAD-INVOICE')).rejects.toThrow(
      'Format nomor invoice tidak valid',
    );
    expect(prisma.order.findUnique).not.toHaveBeenCalled();

    prisma.order.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.getInvoiceStatus('LG-261206-ABCDEF'),
    ).rejects.toThrow('Invoice tidak ditemukan');

    const now = new Date('2026-12-06T12:00:00Z');
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 120,
      invoiceNo: 'LG-261206-123ABC',
      orderType: 'MARKETPLACE',
      subtotal: 50000,
      discount: 0,
      total: 50000,
      status: OrderStatus.DELIVERED,
      accessTokenHash: 'secret-hash',
      buyerEmail: 'hidden@example.com',
      createdAt: now,
      updatedAt: now,
      deliveredAt: now,
      completedAt: null,
      items: [
        {
          id: 901,
          productId: 5,
          variantId: 10,
          qty: 1,
          unitPrice: 50000,
          lineTotal: 50000,
        },
      ],
    });
    prisma.product.findMany.mockResolvedValueOnce([
      { id: 5, name: 'Canva Pro', slug: 'canva-pro' },
    ]);
    prisma.productVariant.findMany.mockResolvedValueOnce([
      { id: 10, name: '1 Bulan' },
    ]);

    const statusRes = await service.getInvoiceStatus('lg-261206-123abc');
    expect(statusRes.invoiceNo).toBe('LG-261206-123ABC');
    expect(statusRes.status).toBe(OrderStatus.DELIVERED);
    expect(statusRes.updatedAt).toBe(now.toISOString());
    expect((statusRes as any).accessTokenHash).toBeUndefined();
    expect((statusRes as any).buyerEmail).toBeUndefined();
    expect((statusRes.items[0] as any).codes).toBeUndefined();
  });

  it('returns decrypted stock codes only when SHA-256 token hash matches (Task 2.12)', async () => {
    const { service, prisma } = createService();
    const rawToken = 'token-rahasia-pembeli-212';
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const encrypted = encryptStockCode('SECRET-KEY-XYZ-99');

    await expect(
      service.getOrderDelivery('LG-261206-123ABC', ''),
    ).rejects.toThrow('Token akses pesanan diperlukan');

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 121,
      invoiceNo: 'LG-261206-123ABC',
      accessTokenHash: tokenHash,
      status: OrderStatus.DELIVERED,
      items: [],
    });
    await expect(
      service.getOrderDelivery('LG-261206-123ABC', 'wrong-token'),
    ).rejects.toThrow('Token akses pesanan tidak valid');

    const now = new Date('2026-12-06T12:00:00Z');
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 121,
      invoiceNo: 'LG-261206-123ABC',
      buyerName: 'Sari',
      buyerEmail: 'sari@example.com',
      subtotal: 50000,
      discount: 0,
      total: 50000,
      accessTokenHash: tokenHash,
      status: OrderStatus.DELIVERED,
      deliveredAt: now,
      releaseAt: null,
      completedAt: null,
      items: [
        {
          id: 902,
          productId: 5,
          variantId: 10,
          qty: 1,
          unitPrice: 50000,
          lineTotal: 50000,
          warrantyUntil: null,
        },
      ],
    });
    prisma.product.findMany.mockResolvedValueOnce([
      { id: 5, name: 'Canva Pro', slug: 'canva-pro' },
    ]);
    prisma.productVariant.findMany.mockResolvedValueOnce([
      { id: 10, name: '1 Bulan' },
    ]);
    prisma.stockItem.findMany.mockResolvedValueOnce([
      { id: 300, orderItemId: 902, codeEncrypted: encrypted },
    ]);
    prisma.review.findMany.mockResolvedValueOnce([]);

    const delivery = await service.getOrderDelivery('LG-261206-123ABC', rawToken);
    expect(delivery.items[0].codes).toEqual(['SECRET-KEY-XYZ-99']);
  });
});
