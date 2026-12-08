import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from '../products/products.service';
import { FlashSalesService } from './flash-sales.service';

const mockPrisma = {
  seller: {
    findUnique: jest.fn(),
  },
  productVariant: {
    findUnique: jest.fn(),
  },
  flashSale: {
    findFirst: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

const mockProductsService = {
  invalidateCatalogCache: jest.fn(),
};

describe('FlashSalesService', () => {
  let service: FlashSalesService;

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FlashSalesService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ProductsService, useValue: mockProductsService },
      ],
    }).compile();

    service = module.get<FlashSalesService>(FlashSalesService);
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('computeStatus', () => {
    const now = new Date('2026-12-08T12:00:00.000Z');

    it('returns DISABLED when isActive is false', () => {
      const row = {
        isActive: false,
        startsAt: new Date('2026-12-08T10:00:00.000Z'),
        endsAt: new Date('2026-12-08T18:00:00.000Z'),
      };
      expect(service.computeStatus(row, now)).toBe('DISABLED');
    });

    it('returns ENDED when now >= endsAt', () => {
      const row = {
        isActive: true,
        startsAt: new Date('2026-12-08T08:00:00.000Z'),
        endsAt: new Date('2026-12-08T11:00:00.000Z'),
      };
      expect(service.computeStatus(row, now)).toBe('ENDED');
    });

    it('returns UPCOMING when now < startsAt', () => {
      const row = {
        isActive: true,
        startsAt: new Date('2026-12-08T14:00:00.000Z'),
        endsAt: new Date('2026-12-08T18:00:00.000Z'),
      };
      expect(service.computeStatus(row, now)).toBe('UPCOMING');
    });

    it('returns ACTIVE when within startsAt..endsAt', () => {
      const row = {
        isActive: true,
        startsAt: new Date('2026-12-08T10:00:00.000Z'),
        endsAt: new Date('2026-12-08T18:00:00.000Z'),
      };
      expect(service.computeStatus(row, now)).toBe('ACTIVE');
    });
  });

  describe('createSellerFlashSale', () => {
    const sellerId = 1;
    const dto = {
      variantId: 10,
      salePrice: 35000,
      startsAt: '2026-12-08T18:00:00.000Z',
      endsAt: '2026-12-08T21:00:00.000Z',
    };

    const ownedVariant = {
      id: 10,
      name: '180 Diamond',
      price: 42000,
      isActive: true,
      product: {
        id: 100,
        name: 'Voucher Game 180 Diamond',
        slug: 'voucher-game-180-diamond',
        sellerId,
        status: 'ACTIVE',
      },
      _count: { stock: 50 },
    };

    it('throws ForbiddenException if seller is not VERIFIED', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'PENDING',
      });
      await expect(
        service.createSellerFlashSale(sellerId, dto),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException if variant does not exist', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'VERIFIED',
      });
      mockPrisma.productVariant.findUnique.mockResolvedValue(null);
      await expect(
        service.createSellerFlashSale(sellerId, dto),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException if variant belongs to another seller', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'VERIFIED',
      });
      mockPrisma.productVariant.findUnique.mockResolvedValue({
        ...ownedVariant,
        product: { ...ownedVariant.product, sellerId: 999 },
      });
      await expect(
        service.createSellerFlashSale(sellerId, dto),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects salePrice equal to or greater than normal variant price', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'VERIFIED',
      });
      mockPrisma.productVariant.findUnique.mockResolvedValue(ownedVariant);

      await expect(
        service.createSellerFlashSale(sellerId, { ...dto, salePrice: 42000 }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.createSellerFlashSale(sellerId, { ...dto, salePrice: 0 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects endsAt before or equal to startsAt', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'VERIFIED',
      });
      mockPrisma.productVariant.findUnique.mockResolvedValue(ownedVariant);

      await expect(
        service.createSellerFlashSale(sellerId, {
          ...dto,
          startsAt: dto.endsAt,
          endsAt: dto.startsAt,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects overlapping active flash sale period for same variant', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'VERIFIED',
      });
      mockPrisma.productVariant.findUnique.mockResolvedValue(ownedVariant);
      mockPrisma.flashSale.findFirst.mockResolvedValue({
        id: 5,
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
      });

      await expect(
        service.createSellerFlashSale(sellerId, dto),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates flash sale without modifying stock and invalidates catalog cache', async () => {
      mockPrisma.seller.findUnique.mockResolvedValue({
        id: sellerId,
        status: 'VERIFIED',
      });
      mockPrisma.productVariant.findUnique.mockResolvedValue(ownedVariant);
      mockPrisma.flashSale.findFirst.mockResolvedValue(null);
      mockPrisma.flashSale.create.mockResolvedValue({
        id: 7,
        variantId: dto.variantId,
        salePrice: dto.salePrice,
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
        isActive: true,
      });

      const result = await service.createSellerFlashSale(sellerId, dto);
      expect(result.id).toBe(7);
      expect(result.productId).toBe(100);
      expect(result.salePrice).toBe(35000);
      expect(result.normalPrice).toBe(42000);
      expect(result.availableStock).toBe(50);
      expect(result.status).toBe('UPCOMING');
      expect(result.serverTime).toBe('2026-12-08T12:00:00.000Z');
      expect(mockProductsService.invalidateCatalogCache).toHaveBeenCalledTimes(1);
    });
  });

  describe('listActiveFlashSales', () => {
    it('returns active flash sales along with authoritative serverTime', async () => {
      mockPrisma.flashSale.findMany.mockResolvedValue([
        {
          id: 1,
          salePrice: 35000,
          startsAt: new Date('2026-12-08T10:00:00.000Z'),
          endsAt: new Date('2026-12-08T18:00:00.000Z'),
          variant: {
            id: 10,
            name: 'Variant A',
            price: 42000,
            _count: { stock: 20 },
            product: {
              id: 100,
              name: 'Product A',
              slug: 'product-a',
              imageUrl: null,
              ratingAvg: 4.5,
              reviewCount: 12,
              soldCount: 45,
              category: { name: 'Game', slug: 'game' },
              seller: {
                id: 1,
                storeName: 'Store',
                slug: 'store',
                verifiedBadge: true,
              },
            },
          },
        },
      ]);

      const result = await service.listActiveFlashSales();
      expect(result.serverTime).toBe('2026-12-08T12:00:00.000Z');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].productName).toBe('Product A');
      expect(result.items[0].salePrice).toBe(35000);
      expect(result.items[0].availableStock).toBe(20);
      expect(result.items[0].discountPercent).toBe(17);
    });
  });

  describe('disableAdminFlashSale', () => {
    it('throws NotFoundException when flash sale is missing', async () => {
      mockPrisma.flashSale.findUnique.mockResolvedValue(null);
      await expect(service.disableAdminFlashSale(99)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('disables flash sale and invalidates catalog cache', async () => {
      mockPrisma.flashSale.findUnique.mockResolvedValue({
        id: 5,
        isActive: true,
      });
      mockPrisma.flashSale.update.mockResolvedValue({
        id: 5,
        isActive: false,
      });

      const result = await service.disableAdminFlashSale(5);
      expect(result.id).toBe(5);
      expect(result.isActive).toBe(false);
      expect(result.status).toBe('DISABLED');
      expect(mockProductsService.invalidateCatalogCache).toHaveBeenCalledTimes(1);
    });
  });
});
