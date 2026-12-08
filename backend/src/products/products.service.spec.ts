import { ProductStatus, SellerStatus, StockStatus } from '@prisma/client';
import {
  CATALOG_CACHE_PREFIX,
  CATALOG_CACHE_TTL_SECONDS,
  ProductsService,
} from './products.service';
import { decryptStockCode, encryptStockCode } from './stock-crypto.util';

describe('ProductsService (Task 2.6 Catalog & Redis Cache)', () => {
  const sampleRawProducts = [
    {
      id: 1,
      name: 'Canva Pro 1 Tahun',
      slug: 'canva-pro-1-tahun',
      catalogKey: 'canva-pro',
      ratingAvg: '4.8',
      reviewCount: 12,
      soldCount: 40,
      createdAt: new Date('2026-12-01T10:00:00Z'),
      category: { id: 1, name: 'Software', slug: 'software' },
      seller: {
        id: 10,
        storeName: 'Toko Resmi',
        slug: 'toko-resmi',
        verifiedBadge: true,
      },
      variants: [
        { id: 101, name: '1 Tahun', price: 75000, flashSales: [] },
      ],
    },
    {
      id: 2,
      name: 'Valorant Points 1000',
      slug: 'valorant-points-1000',
      catalogKey: 'valorant-points',
      ratingAvg: '4.2',
      reviewCount: 5,
      soldCount: 15,
      createdAt: new Date('2026-12-02T10:00:00Z'),
      category: { id: 2, name: 'Game', slug: 'game' },
      seller: {
        id: 11,
        storeName: 'Game Mart',
        slug: 'game-mart',
        verifiedBadge: true,
      },
      variants: [
        { id: 102, name: '1000 VP', price: 45000, flashSales: [] },
      ],
    },
  ];

  function createService() {
    const prisma = {
      product: {
        findMany: jest.fn().mockResolvedValue(sampleRawProducts),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      category: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, name: 'Software' }),
      },
      seller: {
        findUnique: jest.fn().mockResolvedValue({ status: SellerStatus.VERIFIED }),
      },
      productVariant: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
      stockItem: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        count: jest.fn().mockResolvedValue(0),
        delete: jest.fn(),
      },
    };

    const redis = {
      getJson: jest.fn().mockResolvedValue(null),
      setJson: jest.fn().mockResolvedValue(undefined),
      delByPattern: jest.fn().mockResolvedValue(undefined),
    };

    const service = new ProductsService(prisma as any, redis as any);
    return { service, prisma, redis };
  }

  it('returns cached catalog result when Redis hits without querying Prisma', async () => {
    const { service, prisma, redis } = createService();
    const cachedPayload = {
      items: [{ id: 99, name: 'Cached Product' }],
      total: 1,
      page: 1,
      take: 24,
    };
    redis.getJson.mockResolvedValueOnce(cachedPayload);

    const res = await service.listPublicProducts({
      categorySlug: 'software',
      sort: 'terlaris',
    });

    expect(res).toEqual(cachedPayload);
    expect(prisma.product.findMany).not.toHaveBeenCalled();
    expect(redis.setJson).not.toHaveBeenCalled();
  });

  it('queries Prisma on cache miss, filters/sorts correctly, and caches for 60s', async () => {
    const { service, prisma, redis } = createService();

    const res = await service.listPublicProducts({
      minPrice: 40000,
      maxPrice: 80000,
      sort: 'termurah',
      page: 1,
      take: 10,
    });

    expect(prisma.product.findMany).toHaveBeenCalledTimes(1);
    expect(res.total).toBe(2);
    expect(res.items[0].name).toBe('Valorant Points 1000'); // 45000 < 75000
    expect(redis.setJson).toHaveBeenCalledWith(
      expect.stringContaining(CATALOG_CACHE_PREFIX),
      expect.objectContaining({ total: 2, page: 1, take: 10 }),
      CATALOG_CACHE_TTL_SECONDS,
    );
  });

  it('supports pagination slice on catalog items', async () => {
    const { service } = createService();

    const page2 = await service.listPublicProducts({
      sort: 'terbaru',
      page: 2,
      take: 1,
    });

    expect(page2.total).toBe(2);
    expect(page2.items).toHaveLength(1);
    expect(page2.items[0].id).toBe(1);
  });

  it('invalidates catalog Redis cache when product is created, updated, or deleted', async () => {
    const { service, prisma, redis } = createService();
    prisma.product.findUnique.mockResolvedValue(null);
    prisma.product.create.mockResolvedValue({ id: 3, name: 'New Product' });

    await service.createProduct(10, {
      name: 'New Product',
      catalogKey: 'new-product',
      categoryId: 1,
      description: 'Deskripsi lengkap produk digital minimal dua puluh karakter.',
      warrantyDays: 7,
      affiliateCommissionPercent: 10,
      variants: [{ name: 'Standar', price: 25000 }],
    });
    expect(redis.delByPattern).toHaveBeenCalledWith(`${CATALOG_CACHE_PREFIX}*`);

    redis.delByPattern.mockClear();
    prisma.product.findUnique.mockResolvedValue({
      id: 3,
      sellerId: 10,
      name: 'New Product',
      slug: 'new-product',
      variants: [{ id: 1, isActive: true }],
    });
    prisma.product.update.mockResolvedValue({
      id: 3,
      status: ProductStatus.ACTIVE,
      variants: [],
      category: { id: 1, name: 'Software', slug: 'software' },
    });

    await service.updateProduct(10, 3, { status: ProductStatus.ACTIVE });
    expect(redis.delByPattern).toHaveBeenCalledWith(`${CATALOG_CACHE_PREFIX}*`);

    redis.delByPattern.mockClear();
    await service.deleteProduct(10, 3);
    expect(redis.delByPattern).toHaveBeenCalledWith(`${CATALOG_CACHE_PREFIX}*`);
  });

  it('rejects publishProduct when no active variant exists and succeeds when active variant exists', async () => {
    const { service, prisma, redis } = createService();
    prisma.product.findUnique.mockResolvedValueOnce({
      id: 5,
      sellerId: 10,
      status: ProductStatus.DRAFT,
      variants: [{ id: 1, isActive: false }],
    });

    await expect(service.publishProduct(10, 5)).rejects.toThrow(
      'Minimal harus ada 1 varian aktif sebelum produk dapat ditayangkan',
    );

    prisma.product.findUnique.mockResolvedValueOnce({
      id: 5,
      sellerId: 10,
      status: ProductStatus.DRAFT,
      variants: [{ id: 1, isActive: true }],
    });
    prisma.product.update.mockResolvedValueOnce({
      id: 5,
      status: ProductStatus.ACTIVE,
      variants: [{ id: 1, name: 'Standar', price: 25000, isActive: true }],
      category: { id: 1, name: 'Software', slug: 'software' },
    });

    const published = await service.publishProduct(10, 5);
    expect(published.status).toBe(ProductStatus.ACTIVE);
    expect(redis.delByPattern).toHaveBeenCalledWith(`${CATALOG_CACHE_PREFIX}*`);
  });

  it('updates variant by id and prevents deactivating last active variant on ACTIVE product', async () => {
    const { service, prisma, redis } = createService();
    prisma.productVariant.findUnique
      .mockResolvedValueOnce({
        id: 20,
        product: { id: 5, sellerId: 10, status: ProductStatus.ACTIVE },
      })
      .mockResolvedValueOnce({
        id: 20,
        product: { id: 5, sellerId: 10, status: ProductStatus.ACTIVE },
      });
    prisma.productVariant.count.mockResolvedValueOnce(0);

    await expect(
      service.updateVariantById(10, 20, { isActive: false }),
    ).rejects.toThrow('Produk aktif wajib memiliki minimal 1 varian aktif');

    prisma.productVariant.findUnique
      .mockResolvedValueOnce({
        id: 20,
        product: { id: 5, sellerId: 10, status: ProductStatus.DRAFT },
      })
      .mockResolvedValueOnce({
        id: 20,
        product: { id: 5, sellerId: 10, status: ProductStatus.DRAFT },
      });
    prisma.productVariant.update.mockResolvedValueOnce({
      id: 20,
      name: '1 Bulan Promo',
      price: 19000,
      isActive: true,
    });

    const updated = await service.updateVariantById(10, 20, {
      name: '1 Bulan Promo',
      price: 19000,
    });
    expect(updated.price).toBe(19000);
    expect(redis.delByPattern).toHaveBeenCalledWith(`${CATALOG_CACHE_PREFIX}*`);
  });

  it('encrypts and decrypts stock codes using AES-256-GCM', () => {
    const enc1 = encryptStockCode('SECRET-KEY-001', '32_byte_base64_untuk_aes_256_gcm');
    const enc2 = encryptStockCode('SECRET-KEY-001', '32_byte_base64_untuk_aes_256_gcm');

    expect(enc1.startsWith('enc:v1:')).toBe(true);
    expect(enc1).not.toBe(enc2);
    expect(decryptStockCode(enc1, '32_byte_base64_untuk_aes_256_gcm')).toBe('SECRET-KEY-001');
    expect(decryptStockCode('LEGACY-PLAINTEXT')).toBe('LEGACY-PLAINTEXT');
  });

  it('parses .txt stock file, skips blank/duplicate lines, encrypts codes, and returns summary', async () => {
    const { service, prisma, redis } = createService();
    prisma.productVariant.findUnique.mockResolvedValueOnce({
      id: 30,
      product: { sellerId: 10 },
    });
    // Pretend EXISTING-CODE already exists by hash
    const crypto = require('crypto');
    const existingHash = crypto.createHash('sha256').update('EXISTING-CODE').digest('hex');
    prisma.stockItem.findMany.mockResolvedValueOnce([{ codeHash: existingHash }]);
    prisma.stockItem.count.mockResolvedValueOnce(3);

    const file = {
      originalname: 'codes.txt',
      mimetype: 'text/plain',
      size: 64,
      buffer: Buffer.from('  CODE-A  \n\nCODE-B\nCODE-A\nEXISTING-CODE\n', 'utf8'),
    } as Express.Multer.File;

    const summary = await service.uploadStockFromTxtFile(10, 30, file);

    expect(summary).toEqual(
      expect.objectContaining({
        received: 6,
        emptySkipped: 2,
        added: 2,
        duplicatesSkipped: 2,
        availableStockCount: 3,
      }),
    );
    const createdRows = prisma.stockItem.createMany.mock.calls[0][0].data;
    expect(createdRows).toHaveLength(2);
    expect(createdRows[0].codeEncrypted.startsWith('enc:v1:')).toBe(true);
    expect(redis.delByPattern).toHaveBeenCalledWith(`${CATALOG_CACHE_PREFIX}*`);
  });

  it('allows deleting AVAILABLE stock item and blocks deleting SOLD stock item', async () => {
    const { service, prisma } = createService();

    prisma.stockItem.findUnique.mockResolvedValueOnce({
      id: 77,
      status: StockStatus.SOLD,
      variant: { product: { sellerId: 10 } },
    });
    await expect(service.deleteAvailableStockItem(10, 77)).rejects.toThrow(
      'Stok yang sudah dikunci pesanan atau terjual tidak dapat dihapus',
    );

    prisma.stockItem.findUnique.mockResolvedValueOnce({
      id: 78,
      status: StockStatus.AVAILABLE,
      variant: { product: { sellerId: 10 } },
    });
    prisma.stockItem.delete.mockResolvedValueOnce({ id: 78 });
    const res = await service.deleteAvailableStockItem(10, 78);
    expect(res.deletedId).toBe(78);
  });
});
