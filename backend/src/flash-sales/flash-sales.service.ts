import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ProductStatus, SellerStatus, StockStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from '../products/products.service';
import { CreateFlashSaleDto } from './dto/flash-sales.dto';

export type FlashSaleComputedStatus =
  | 'ACTIVE'
  | 'UPCOMING'
  | 'ENDED'
  | 'DISABLED';

@Injectable()
export class FlashSalesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly productsService?: ProductsService,
  ) {}

  computeStatus(
    row: { isActive: boolean; startsAt: Date; endsAt: Date },
    now: Date,
  ): FlashSaleComputedStatus {
    if (!row.isActive) return 'DISABLED';
    if (now >= row.endsAt) return 'ENDED';
    if (now < row.startsAt) return 'UPCOMING';
    return 'ACTIVE';
  }

  private async ensureSellerVerified(sellerId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { id: sellerId },
      select: { id: true, status: true },
    });
    if (!seller) {
      throw new NotFoundException('Profil penjual tidak ditemukan');
    }
    if (seller.status !== SellerStatus.VERIFIED) {
      throw new ForbiddenException(
        'Toko harus berstatus VERIFIED untuk mengatur flash sale',
      );
    }
  }

  async createSellerFlashSale(sellerId: number, dto: CreateFlashSaleDto) {
    await this.ensureSellerVerified(sellerId);

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: dto.variantId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            sellerId: true,
            status: true,
          },
        },
        _count: {
          select: {
            stock: { where: { status: StockStatus.AVAILABLE } },
          },
        },
      },
    });

    if (!variant) {
      throw new NotFoundException('Varian produk tidak ditemukan');
    }
    if (variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Varian produk ini bukan milik toko Anda');
    }
    if (!variant.isActive) {
      throw new BadRequestException(
        'Hanya varian aktif yang dapat didaftarkan ke flash sale',
      );
    }
    if (variant.product.status === ProductStatus.REJECTED) {
      throw new BadRequestException(
        'Produk yang ditolak tidak dapat didaftarkan ke flash sale',
      );
    }

    if (dto.salePrice < 1 || dto.salePrice >= variant.price) {
      throw new BadRequestException(
        'Harga flash sale minimal Rp 1 dan harus lebih kecil dari harga normal varian',
      );
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException(
        'Waktu mulai dan waktu selesai wajib berformat tanggal yang valid',
      );
    }
    if (endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException(
        'Waktu selesai harus setelah waktu mulai',
      );
    }

    const now = new Date();
    if (endsAt.getTime() <= now.getTime()) {
      throw new BadRequestException(
        'Waktu selesai flash sale harus berada di masa mendatang',
      );
    }

    const overlapping = await this.prisma.flashSale.findFirst({
      where: {
        variantId: dto.variantId,
        isActive: true,
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      select: { id: true, startsAt: true, endsAt: true },
    });

    if (overlapping) {
      throw new BadRequestException(
        'Varian ini sudah memiliki flash sale aktif pada periode waktu yang sama',
      );
    }

    const created = await this.prisma.flashSale.create({
      data: {
        variantId: dto.variantId,
        salePrice: dto.salePrice,
        startsAt,
        endsAt,
        isActive: true,
      },
    });

    await this.productsService?.invalidateCatalogCache();

    return {
      id: created.id,
      variantId: created.variantId,
      productId: variant.product.id,
      productName: variant.product.name,
      productSlug: variant.product.slug,
      variantName: variant.name,
      normalPrice: variant.price,
      salePrice: created.salePrice,
      availableStock: variant._count.stock,
      startsAt: created.startsAt.toISOString(),
      endsAt: created.endsAt.toISOString(),
      isActive: created.isActive,
      status: this.computeStatus(created, now),
      serverTime: now.toISOString(),
    };
  }

  async listSellerFlashSales(sellerId: number) {
    const now = new Date();
    const rows = await this.prisma.flashSale.findMany({
      where: {
        variant: {
          product: { sellerId },
        },
      },
      orderBy: [{ endsAt: 'desc' }, { id: 'desc' }],
      include: {
        variant: {
          select: {
            id: true,
            name: true,
            price: true,
            isActive: true,
            _count: {
              select: {
                stock: { where: { status: StockStatus.AVAILABLE } },
              },
            },
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
              },
            },
          },
        },
      },
    });

    return {
      serverTime: now.toISOString(),
      items: rows.map((row) => ({
        id: row.id,
        variantId: row.variantId,
        productId: row.variant.product.id,
        productName: row.variant.product.name,
        productSlug: row.variant.product.slug,
        productStatus: row.variant.product.status,
        variantName: row.variant.name,
        normalPrice: row.variant.price,
        salePrice: row.salePrice,
        discountPercent: Math.max(
          1,
          Math.round(((row.variant.price - row.salePrice) / row.variant.price) * 100),
        ),
        availableStock: row.variant._count.stock,
        startsAt: row.startsAt.toISOString(),
        endsAt: row.endsAt.toISOString(),
        isActive: row.isActive,
        status: this.computeStatus(row, now),
      })),
    };
  }

  async disableSellerFlashSale(sellerId: number, flashSaleId: number) {
    const flashSale = await this.prisma.flashSale.findUnique({
      where: { id: flashSaleId },
      include: {
        variant: {
          select: {
            product: { select: { sellerId: true } },
          },
        },
      },
    });

    if (!flashSale) {
      throw new NotFoundException('Flash sale tidak ditemukan');
    }
    if (flashSale.variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Flash sale ini bukan milik toko Anda');
    }

    const updated = await this.prisma.flashSale.update({
      where: { id: flashSaleId },
      data: { isActive: false },
    });

    await this.productsService?.invalidateCatalogCache();

    return {
      id: updated.id,
      isActive: updated.isActive,
      status: 'DISABLED' as const,
      message: 'Flash sale berhasil dinonaktifkan',
    };
  }

  async listActiveFlashSales() {
    const now = new Date();
    const rows = await this.prisma.flashSale.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gt: now },
        variant: {
          isActive: true,
          product: {
            status: ProductStatus.ACTIVE,
            seller: { status: SellerStatus.VERIFIED },
          },
        },
      },
      orderBy: [{ endsAt: 'asc' }, { salePrice: 'asc' }],
      include: {
        variant: {
          select: {
            id: true,
            name: true,
            price: true,
            _count: {
              select: {
                stock: { where: { status: StockStatus.AVAILABLE } },
              },
            },
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                imageUrl: true,
                ratingAvg: true,
                reviewCount: true,
                soldCount: true,
                category: { select: { name: true, slug: true } },
                seller: {
                  select: {
                    id: true,
                    storeName: true,
                    slug: true,
                    verifiedBadge: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return {
      serverTime: now.toISOString(),
      items: rows
        .filter((row) => row.salePrice < row.variant.price)
        .map((row) => ({
          id: row.id,
          variantId: row.variant.id,
          variantName: row.variant.name,
          productId: row.variant.product.id,
          productName: row.variant.product.name,
          productSlug: row.variant.product.slug,
          imageUrl: row.variant.product.imageUrl ?? null,
          categoryName: row.variant.product.category.name,
          categorySlug: row.variant.product.category.slug,
          sellerId: row.variant.product.seller.id,
          sellerName: row.variant.product.seller.storeName,
          sellerSlug: row.variant.product.seller.slug,
          sellerVerified: row.variant.product.seller.verifiedBadge,
          normalPrice: row.variant.price,
          salePrice: row.salePrice,
          discountPercent: Math.max(
            1,
            Math.round(
              ((row.variant.price - row.salePrice) / row.variant.price) * 100,
            ),
          ),
          availableStock: row.variant._count.stock,
          startsAt: row.startsAt.toISOString(),
          endsAt: row.endsAt.toISOString(),
          ratingAvg: Number(row.variant.product.ratingAvg),
          reviewCount: row.variant.product.reviewCount,
          soldCount: row.variant.product.soldCount,
        })),
    };
  }

  async listAdminFlashSales(statusFilter?: string) {
    const now = new Date();
    const rows = await this.prisma.flashSale.findMany({
      orderBy: [{ isActive: 'desc' }, { endsAt: 'desc' }, { id: 'desc' }],
      include: {
        variant: {
          select: {
            id: true,
            name: true,
            price: true,
            _count: {
              select: {
                stock: { where: { status: StockStatus.AVAILABLE } },
              },
            },
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
                seller: {
                  select: {
                    id: true,
                    storeName: true,
                    slug: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const normalizedFilter = statusFilter?.trim().toUpperCase();
    const items = rows
      .map((row) => {
        const status = this.computeStatus(row, now);
        return {
          id: row.id,
          variantId: row.variantId,
          variantName: row.variant.name,
          productId: row.variant.product.id,
          productName: row.variant.product.name,
          productSlug: row.variant.product.slug,
          productStatus: row.variant.product.status,
          sellerId: row.variant.product.seller.id,
          sellerName: row.variant.product.seller.storeName,
          sellerSlug: row.variant.product.seller.slug,
          normalPrice: row.variant.price,
          salePrice: row.salePrice,
          discountPercent: Math.max(
            1,
            Math.round(
              ((row.variant.price - row.salePrice) / row.variant.price) * 100,
            ),
          ),
          availableStock: row.variant._count.stock,
          startsAt: row.startsAt.toISOString(),
          endsAt: row.endsAt.toISOString(),
          isActive: row.isActive,
          status,
        };
      })
      .filter((item) =>
        normalizedFilter && normalizedFilter !== 'ALL'
          ? item.status === normalizedFilter
          : true,
      );

    return {
      serverTime: now.toISOString(),
      items,
    };
  }

  async disableAdminFlashSale(id: number) {
    const existing = await this.prisma.flashSale.findUnique({
      where: { id },
      select: { id: true, isActive: true },
    });

    if (!existing) {
      throw new NotFoundException('Flash sale tidak ditemukan');
    }

    const updated = await this.prisma.flashSale.update({
      where: { id },
      data: { isActive: false },
    });

    await this.productsService?.invalidateCatalogCache();

    return {
      id: updated.id,
      isActive: updated.isActive,
      status: 'DISABLED' as const,
      message: 'Flash sale berhasil dinonaktifkan oleh admin',
    };
  }
}
