import { ProductStatus, SellerStatus } from '@prisma/client';
import { createHash } from 'crypto';
import { ChatService } from './chat.service';

describe('ChatService (Task 2.14 Chat Pembeli & Penjual)', () => {
  function createHarness() {
    const tx = {
      chatThread: {
        create: jest.fn(),
        update: jest.fn(),
      },
      chatMessage: {
        create: jest.fn(),
      },
    };

    const prisma = {
      product: {
        findUnique: jest.fn(),
      },
      chatThread: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      chatMessage: {
        create: jest.fn(),
      },
      seller: {
        findUnique: jest.fn(),
      },
      notificationLog: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },
      $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<unknown>) =>
        cb(tx),
      ),
    };

    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'FRONTEND_URL') return 'http://localhost:3000';
        if (key === 'SMTP_HOST') return 'smtp.contoh.id';
        return undefined;
      }),
    };

    const service = new ChatService(prisma as any, configService as any);
    return { service, prisma, tx };
  }

  it('creates thread once per (productId, sellerId, buyerEmail), stores SHA-256 hash, and hides seller PII', async () => {
    const { service, prisma, tx } = createHarness();

    prisma.product.findUnique.mockResolvedValueOnce({
      id: 10,
      name: 'Canva Pro',
      slug: 'canva-pro',
      status: ProductStatus.ACTIVE,
      sellerId: 5,
      seller: {
        id: 5,
        storeName: 'Toko Amanah',
        slug: 'toko-amanah',
        status: SellerStatus.VERIFIED,
      },
    });
    prisma.chatThread.findFirst.mockResolvedValueOnce(null);
    tx.chatThread.create.mockImplementationOnce(async ({ data }: any) => ({
      id: 71,
      ...data,
    }));

    const first = await service.createThread({
      productId: 10,
      buyerName: 'Budi Pembeli',
      buyerEmail: 'Budi@Example.com',
      initialMessage: 'Apakah bisa untuk Mac?',
    });

    expect(first.threadId).toBe(71);
    expect(first.accessToken).toHaveLength(64);
    const expectedHash = createHash('sha256')
      .update(first.accessToken)
      .digest('hex');
    expect(tx.chatThread.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: 10,
        sellerId: 5,
        buyerEmail: 'budi@example.com',
        accessTokenHash: expectedHash,
      }),
    });
    expect(tx.chatMessage.create).toHaveBeenCalledWith({
      data: {
        threadId: 71,
        senderRole: 'BUYER',
        body: 'Apakah bisa untuk Mac?',
      },
    });
    expect((first as any).sellerEmail).toBeUndefined();

    // Calling again for same (product, seller, email) reuses thread 71 instead of creating duplicate
    prisma.product.findUnique.mockResolvedValueOnce({
      id: 10,
      name: 'Canva Pro',
      slug: 'canva-pro',
      status: ProductStatus.ACTIVE,
      sellerId: 5,
      seller: {
        id: 5,
        storeName: 'Toko Amanah',
        slug: 'toko-amanah',
        status: SellerStatus.VERIFIED,
      },
    });
    prisma.chatThread.findFirst.mockResolvedValueOnce({ id: 71 });
    tx.chatThread.update.mockResolvedValueOnce({ id: 71 });

    const second = await service.createThread({
      productId: 10,
      buyerName: 'Budi Updated',
      buyerEmail: 'budi@example.com',
    });

    expect(second.threadId).toBe(71);
    expect(tx.chatThread.create).toHaveBeenCalledTimes(1);
    expect(tx.chatThread.update).toHaveBeenCalledTimes(1);
  });

  it('rejects empty or >1000-char messages and blocks other sellers from replying', async () => {
    const { service, prisma } = createHarness();
    const rawToken = 'buyer-chat-token-abc';
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    await expect(
      service.sendBuyerMessage(rawToken, { body: '    ' }),
    ).rejects.toThrow('Pesan tidak boleh kosong');

    await expect(
      service.sendBuyerMessage(rawToken, { body: 'a'.repeat(1001) }),
    ).rejects.toThrow('Pesan maksimal 1000 karakter');

    prisma.chatThread.findFirst.mockResolvedValueOnce({
      id: 71,
      buyerName: 'Budi',
      createdAt: new Date('2026-12-08T10:00:00Z'),
      product: {
        id: 10,
        name: 'Canva Pro',
        slug: 'canva-pro',
        seller: {
          storeName: 'Toko Amanah',
          slug: 'toko-amanah',
          verifiedBadge: true,
        },
      },
      messages: [
        {
          id: 1,
          senderRole: 'BUYER',
          body: 'Halo',
          createdAt: new Date('2026-12-08T10:01:00Z'),
        },
      ],
    });

    const thread = await service.getBuyerThread(rawToken);
    expect(prisma.chatThread.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { accessTokenHash: tokenHash },
      }),
    );
    expect(thread.storeName).toBe('Toko Amanah');
    expect((thread as any).sellerEmail).toBeUndefined();

    // Seller ownership check
    prisma.seller.findUnique.mockResolvedValueOnce({ id: 99 });
    prisma.chatThread.findUnique.mockResolvedValueOnce({ id: 71, sellerId: 5 });

    await expect(
      service.sendSellerMessage(500, 71, { body: 'Balasan tidak sah' }),
    ).rejects.toThrow('tidak berhak');
  });
});
