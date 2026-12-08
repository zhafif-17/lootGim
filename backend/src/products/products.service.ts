import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CategoryType,
  Prisma,
  ProductStatus,
  ReviewStatus,
  SellerStatus,
  StockStatus,
} from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateProductDto, CreateVariantDto } from './dto/create-product.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { UpdateProductDto, UpdateVariantDto } from './dto/update-product.dto';
import { UploadStockDto } from './dto/upload-stock.dto';
import {
  decryptStockCode,
  encryptStockCode,
  maskStockCode,
} from './stock-crypto.util';

export const CATALOG_CACHE_PREFIX = 'catalog:products:';
export const CATALOG_CACHE_TTL_SECONDS = 60;
export const MAX_STOCK_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PRODUCT_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_PRODUCT_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const PRODUCT_IMAGE_UPLOAD_DIR = path.resolve(
  process.cwd(),
  'uploads',
  'products',
);

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly redis?: RedisService,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  async invalidateCatalogCache(): Promise<void> {
    await this.redis?.delByPattern(`${CATALOG_CACHE_PREFIX}*`);
  }

  /* ── helpers ───────────────────────────────────────── */

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private hashCode(code: string): string {
    return createHash('sha256').update(code.trim()).digest('hex');
  }

  private async ensureSellerVerified(sellerId: number) {
    const seller = await this.prisma.seller.findUnique({
      where: { id: sellerId },
      select: { status: true },
    });
    if (!seller) throw new NotFoundException('Profil penjual tidak ditemukan');
    if (seller.status !== SellerStatus.VERIFIED) {
      throw new ForbiddenException(
        'Toko harus berstatus VERIFIED sebelum bisa mengelola produk',
      );
    }
  }

  /* ── categories (public) ───────────────────────────── */

  async listCategories(type?: CategoryType) {
    const validType =
      type === CategoryType.MARKETPLACE || type === CategoryType.TOPUP
        ? type
        : undefined;

    return this.prisma.category.findMany({
      where: validType ? { type: validType } : undefined,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        platformCommissionPercent: true,
      },
    });
  }

  /* ── create ────────────────────────────────────────── */

  async createProduct(sellerId: number, dto: CreateProductDto) {
    await this.ensureSellerVerified(sellerId);

    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category) throw new BadRequestException('Kategori tidak ditemukan');

    const baseSlug = this.slugify(dto.name) || 'produk';
    let slug = baseSlug;
    let suffix = 0;
    while (await this.prisma.product.findUnique({ where: { slug } })) {
      suffix++;
      slug = `${baseSlug}-${suffix}`;
    }

    const catalogKey =
      dto.catalogKey?.trim().toLowerCase() ||
      `${this.slugify(dto.name) || 'produk'}-${category.slug}`;

    const created = await this.prisma.product.create({
      data: {
        sellerId,
        categoryId: dto.categoryId,
        name: dto.name.trim(),
        slug,
        catalogKey,
        description: dto.description.trim(),
        warrantyDays: dto.warrantyDays ?? 0,
        affiliateCommissionPercent: dto.affiliateCommissionPercent ?? 10,
        status: ProductStatus.DRAFT,
        ...(dto.variants?.length
          ? {
              variants: {
                create: dto.variants.map((v) => ({
                  name: v.name.trim(),
                  price: v.price,
                })),
              },
            }
          : {}),
      },
      include: {
        variants: { select: { id: true, name: true, price: true, isActive: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    await this.invalidateCatalogCache();
    return created;
  }

  /* ── list (seller's own) ───────────────────────────── */

  async listMyProducts(sellerId: number, query: ListProductsQueryDto) {
    const term = query.search?.trim();
    const take = query.take ?? 50;
    const page = query.page ?? 1;

    const where: Prisma.ProductWhereInput = {
      sellerId,
      ...(query.status ? { status: query.status } : {}),
      ...(term
        ? {
            OR: [
              { name: { contains: term } },
              { catalogKey: { contains: term } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * take,
        take,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: {
            select: {
              id: true,
              name: true,
              price: true,
              isActive: true,
              _count: { select: { stock: { where: { status: StockStatus.AVAILABLE } } } },
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, take };
  }

  /* ── list (public) ────────────────────────────────── */

  async listPublicProducts(query: {
    categorySlug?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    page?: number;
    take?: number;
    sort?: string;
  }) {
    const take = query.take && !Number.isNaN(query.take) ? query.take : 24;
    const page = query.page && !Number.isNaN(query.page) ? query.page : 1;
    const term = query.search?.trim();
    const minPrice =
      query.minPrice !== undefined && !Number.isNaN(query.minPrice)
        ? query.minPrice
        : undefined;
    const maxPrice =
      query.maxPrice !== undefined && !Number.isNaN(query.maxPrice)
        ? query.maxPrice
        : undefined;
    const minRating =
      query.minRating !== undefined && !Number.isNaN(query.minRating)
        ? query.minRating
        : undefined;
    const sortMode = query.sort || 'terlaris';

    const cacheKey = `${CATALOG_CACHE_PREFIX}${JSON.stringify({
      category: query.categorySlug ?? '',
      search: term ?? '',
      minPrice: minPrice ?? '',
      maxPrice: maxPrice ?? '',
      minRating: minRating ?? '',
      sort: sortMode,
      page,
      take,
    })}`;

    const cached = await this.redis?.getJson<{
      items: {
        id: number;
        name: string;
        slug: string;
        catalogKey: string;
        imageUrl: string | null;
        categoryName: string;
        categorySlug: string;
        sellerId: number;
        sellerName: string;
        sellerSlug: string;
        sellerVerified: boolean;
        ratingAvg: number;
        reviewCount: number;
        soldCount: number;
        minPrice: number;
        baseMinPrice: number;
        flashPrice: number | null;
        createdAt: Date | string;
        variants: {
          id: number;
          name: string;
          price: number;
          flashPrice: number | undefined;
        }[];
      }[];
      total: number;
      page: number;
      take: number;
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const now = new Date();

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.ACTIVE,
      seller: { status: SellerStatus.VERIFIED },
      variants: { some: { isActive: true } },
      ...(query.categorySlug ? { category: { slug: query.categorySlug } } : {}),
      ...(minRating !== undefined ? { ratingAvg: { gte: minRating } } : {}),
      ...(term
        ? {
            OR: [
              { name: { contains: term } },
              { catalogKey: { contains: term } },
            ],
          }
        : {}),
    };

    const rawProducts = await this.prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        catalogKey: true,
        imageUrl: true,
        ratingAvg: true,
        reviewCount: true,
        soldCount: true,
        createdAt: true,
        category: { select: { id: true, name: true, slug: true } },
        seller: {
          select: { id: true, storeName: true, slug: true, verifiedBadge: true },
        },
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
          select: {
            id: true,
            name: true,
            price: true,
            flashSales: {
              where: {
                isActive: true,
                startsAt: { lte: now },
                endsAt: { gt: now },
              },
              orderBy: { salePrice: 'asc' },
              take: 1,
              select: { salePrice: true, endsAt: true },
            },
          },
        },
      },
    });

    const mapped = rawProducts
      .map((item) => {
        const prices = item.variants.map((v) => v.flashSales[0]?.salePrice ?? v.price);
        const minActivePrice = prices.length > 0 ? Math.min(...prices) : 0;
        const flashVariant = item.variants.find((v) => v.flashSales.length > 0);
        return {
          id: item.id,
          name: item.name,
          slug: item.slug,
          catalogKey: item.catalogKey,
          imageUrl: item.imageUrl ?? null,
          categoryName: item.category.name,
          categorySlug: item.category.slug,
          sellerId: item.seller.id,
          sellerName: item.seller.storeName,
          sellerSlug: item.seller.slug,
          sellerVerified: item.seller.verifiedBadge,
          ratingAvg: Number(item.ratingAvg),
          reviewCount: item.reviewCount,
          soldCount: item.soldCount,
          minPrice: minActivePrice,
          baseMinPrice:
            item.variants.length > 0
              ? Math.min(...item.variants.map((v) => v.price))
              : 0,
          flashPrice: flashVariant?.flashSales[0]?.salePrice ?? null,
          createdAt: item.createdAt,
          variants: item.variants.map((v) => ({
            id: v.id,
            name: v.name,
            price: v.price,
            flashPrice: v.flashSales[0]?.salePrice,
          })),
        };
      })
      .filter((item) => {
        if (item.variants.length === 0) return false;
        if (
          minPrice !== undefined &&
          !item.variants.some((v) => (v.flashPrice ?? v.price) >= minPrice)
        ) {
          return false;
        }
        if (
          maxPrice !== undefined &&
          !item.variants.some((v) => (v.flashPrice ?? v.price) <= maxPrice)
        ) {
          return false;
        }
        return true;
      });

    mapped.sort((a, b) => {
      if (sortMode === 'termurah' || sortMode === 'cheapest') {
        return a.minPrice - b.minPrice;
      }
      if (sortMode === 'terbaru' || sortMode === 'newest') {
        return b.createdAt.getTime() - a.createdAt.getTime();
      }
      // terlaris / best_selling
      return b.soldCount - a.soldCount || b.id - a.id;
    });

    const total = mapped.length;
    const start = (page - 1) * take;
    const items = mapped.slice(start, start + take);

    const response = { items, total, page, take };
    await this.redis?.setJson(cacheKey, response, CATALOG_CACHE_TTL_SECONDS);
    return response;
  }

  async getPublicProductBySlug(slug: string) {
    const now = new Date();
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        seller: {
          select: {
            id: true,
            storeName: true,
            slug: true,
            status: true,
            verifiedBadge: true,
          },
        },
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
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
            flashSales: {
              where: {
                isActive: true,
                startsAt: { lte: now },
                endsAt: { gt: now },
              },
              orderBy: { salePrice: 'asc' },
              take: 1,
              select: { salePrice: true, endsAt: true },
            },
          },
        },
        reviews: {
          where: { status: ReviewStatus.PUBLISHED },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            productId: true,
            buyerName: true,
            rating: true,
            body: true,
            createdAt: true,
          },
        },
      },
    });

    if (
      !product ||
      product.status !== ProductStatus.ACTIVE ||
      product.seller.status !== SellerStatus.VERIFIED
    ) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    const [sellerAggregate, competingProducts] = await Promise.all([
      this.prisma.product.aggregate({
        where: { sellerId: product.seller.id, status: ProductStatus.ACTIVE },
        _sum: { soldCount: true },
        _avg: { ratingAvg: true },
      }),
      this.prisma.product.findMany({
        where: {
          catalogKey: product.catalogKey,
          status: ProductStatus.ACTIVE,
          seller: { status: SellerStatus.VERIFIED },
          variants: { some: { isActive: true } },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          ratingAvg: true,
          soldCount: true,
          warrantyDays: true,
          seller: {
            select: { id: true, storeName: true, slug: true, verifiedBadge: true },
          },
          variants: {
            where: { isActive: true },
            orderBy: { price: 'asc' },
            take: 1,
            select: { price: true },
          },
        },
      }),
    ]);

    const mappedVariants = product.variants.map((v) => ({
      id: v.id,
      productId: product.id,
      name: v.name,
      price: v.price,
      stock: v._count.stock,
      isActive: v.isActive,
      flashPrice: v.flashSales[0]?.salePrice,
      flashEndsAt: v.flashSales[0]?.endsAt
        ? v.flashSales[0].endsAt.toISOString()
        : undefined,
    }));

    const flashEndsAt =
      mappedVariants.find((v) => v.flashEndsAt)?.flashEndsAt ?? null;

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      catalogKey: product.catalogKey,
      description: product.description,
      imageUrl: product.imageUrl ?? null,
      warrantyDays: product.warrantyDays,
      affiliateCommissionPercent: Number(product.affiliateCommissionPercent),
      ratingAvg: Number(product.ratingAvg),
      reviewCount: product.reviewCount,
      soldCount: product.soldCount,
      categoryName: product.category.name,
      categorySlug: product.category.slug,
      sellerId: product.seller.id,
      sellerName: product.seller.storeName,
      sellerSlug: product.seller.slug,
      sellerVerified: product.seller.verifiedBadge,
      sellerStats: {
        soldCount: sellerAggregate._sum.soldCount ?? 0,
        ratingAvg: Number(sellerAggregate._avg.ratingAvg ?? 0),
      },
      variants: mappedVariants,
      flashEndsAt,
      serverTime: now.toISOString(),
      reviews: product.reviews.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
      otherOffers: competingProducts
        .map((c) => ({
          productId: c.id,
          productSlug: c.slug,
          sellerId: c.seller.id,
          sellerName: c.seller.storeName,
          sellerSlug: c.seller.slug,
          sellerVerified: c.seller.verifiedBadge,
          ratingAvg: Number(c.ratingAvg),
          soldCount: c.soldCount,
          warrantyDays: c.warrantyDays,
          minPrice: c.variants[0]?.price ?? 0,
        }))
        .sort((a, b) => a.minPrice - b.minPrice),
    };
  }

  async getPublicStoreBySlug(slug: string) {
    const seller = await this.prisma.seller.findUnique({
      where: { slug },
      select: {
        id: true,
        storeName: true,
        slug: true,
        status: true,
        verifiedBadge: true,
        createdAt: true,
      },
    });

    if (!seller || seller.status === SellerStatus.BLOCKED) {
      throw new NotFoundException('Toko tidak ditemukan');
    }

    const productsRes =
      seller.status === SellerStatus.VERIFIED
        ? await this.prisma.product.findMany({
            where: {
              sellerId: seller.id,
              status: ProductStatus.ACTIVE,
              variants: { some: { isActive: true } },
            },
            orderBy: { soldCount: 'desc' },
            select: {
              id: true,
              name: true,
              slug: true,
              catalogKey: true,
              imageUrl: true,
              ratingAvg: true,
              reviewCount: true,
              soldCount: true,
              createdAt: true,
              category: { select: { name: true, slug: true } },
              variants: {
                where: { isActive: true },
                orderBy: { price: 'asc' },
                select: {
                  id: true,
                  name: true,
                  price: true,
                },
              },
            },
          })
        : [];

    const totalSold = productsRes.reduce((sum, p) => sum + p.soldCount, 0);
    const rated = productsRes.filter((p) => p.reviewCount > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, p) => sum + Number(p.ratingAvg), 0) / rated.length
        : 0;

    return {
      seller: {
        id: seller.id,
        storeName: seller.storeName,
        slug: seller.slug,
        status: seller.status,
        verifiedBadge: seller.verifiedBadge,
        soldCount: totalSold,
        ratingAvg: Number(avgRating.toFixed(1)),
      },
      products: productsRes.map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        catalogKey: item.catalogKey,
        imageUrl: item.imageUrl ?? null,
        categoryName: item.category.name,
        categorySlug: item.category.slug,
        sellerId: seller.id,
        sellerName: seller.storeName,
        sellerSlug: seller.slug,
        sellerVerified: seller.verifiedBadge,
        ratingAvg: Number(item.ratingAvg),
        reviewCount: item.reviewCount,
        soldCount: item.soldCount,
        minPrice: item.variants[0]?.price ?? 0,
        baseMinPrice: item.variants[0]?.price ?? 0,
        flashPrice: null,
        variants: item.variants,
      })),
    };
  }

  /* ── homepage data (public) ────────────────────────── */

  async getHomepageData() {
    const now = new Date();

    const [categories, bestSellersRaw, activeFlashSales, activeSponsors, banners] =
      await Promise.all([
        this.prisma.category.findMany({
          where: { type: CategoryType.MARKETPLACE },
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            slug: true,
            _count: {
              select: {
                products: {
                  where: {
                    status: ProductStatus.ACTIVE,
                    seller: { status: SellerStatus.VERIFIED },
                    variants: { some: { isActive: true } },
                  },
                },
              },
            },
          },
        }),
        this.prisma.product.findMany({
          where: {
            status: ProductStatus.ACTIVE,
            seller: { status: SellerStatus.VERIFIED },
            variants: { some: { isActive: true } },
          },
          orderBy: [{ soldCount: 'desc' }, { createdAt: 'desc' }],
          take: 8,
          select: {
            id: true,
            name: true,
            slug: true,
            catalogKey: true,
            imageUrl: true,
            ratingAvg: true,
            reviewCount: true,
            soldCount: true,
            category: { select: { name: true, slug: true } },
            seller: {
              select: { id: true, storeName: true, slug: true, verifiedBadge: true },
            },
            variants: {
              where: { isActive: true },
              orderBy: { price: 'asc' },
              select: { id: true, name: true, price: true },
            },
          },
        }),
        this.prisma.flashSale.findMany({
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
          orderBy: { endsAt: 'asc' },
          take: 8,
          select: {
            id: true,
            salePrice: true,
            endsAt: true,
            variant: {
              select: {
                id: true,
                name: true,
                price: true,
                product: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    imageUrl: true,
                    ratingAvg: true,
                    reviewCount: true,
                    soldCount: true,
                    category: { select: { slug: true } },
                  },
                },
              },
            },
          },
        }),
        this.prisma.sponsorSlot.findMany({
          where: {
            status: 'ACTIVE',
            startsAt: { lte: now },
            endsAt: { gt: now },
          },
          orderBy: { startsAt: 'asc' },
          take: 4,
          select: { id: true, sellerId: true },
        }),
        this.prisma.banner.findMany({
          where: {
            isActive: true,
            OR: [{ startsAt: null }, { startsAt: { lte: now } }],
            AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
          },
          orderBy: { sortOrder: 'asc' },
          select: { id: true, title: true, imageUrl: true, linkUrl: true },
        }),
      ]);

    const sponsorSellerIds = activeSponsors.map((s) => s.sellerId);
    const sponsorSellers =
      sponsorSellerIds.length > 0
        ? await this.prisma.seller.findMany({
            where: { id: { in: sponsorSellerIds }, status: SellerStatus.VERIFIED },
            select: {
              id: true,
              storeName: true,
              slug: true,
              verifiedBadge: true,
              products: {
                where: { status: ProductStatus.ACTIVE },
                orderBy: { soldCount: 'desc' },
                take: 2,
                select: { name: true, ratingAvg: true },
              },
            },
          })
        : [];

    return {
      serverTime: now.toISOString(),
      banners,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        productCount: c._count.products,
      })),
      bestSellers: bestSellersRaw.map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        catalogKey: item.catalogKey,
        imageUrl: item.imageUrl ?? null,
        categoryName: item.category.name,
        categorySlug: item.category.slug,
        sellerId: item.seller.id,
        sellerName: item.seller.storeName,
        sellerSlug: item.seller.slug,
        sellerVerified: item.seller.verifiedBadge,
        ratingAvg: Number(item.ratingAvg),
        reviewCount: item.reviewCount,
        soldCount: item.soldCount,
        minPrice: item.variants[0]?.price ?? 0,
        variants: item.variants,
      })),
      flashSales: activeFlashSales.map((fs) => ({
        id: fs.id,
        productId: fs.variant.product.id,
        productName: fs.variant.product.name,
        productSlug: fs.variant.product.slug,
        imageUrl: fs.variant.product.imageUrl ?? null,
        categorySlug: fs.variant.product.category.slug,
        variantName: fs.variant.name,
        normalPrice: fs.variant.price,
        salePrice: fs.salePrice,
        endsAt: fs.endsAt.toISOString(),
        ratingAvg: Number(fs.variant.product.ratingAvg),
        reviewCount: fs.variant.product.reviewCount,
        soldCount: fs.variant.product.soldCount,
      })),
      featuredStores: sponsorSellers.map((s) => ({
        id: s.id,
        sellerName: s.storeName,
        sellerSlug: s.slug,
        verified: s.verifiedBadge,
        rating:
          s.products.length > 0
            ? Number(
                (
                  s.products.reduce((a, p) => a + Number(p.ratingAvg), 0) /
                  s.products.length
                ).toFixed(1),
              )
            : 0,
        topProductNames: s.products.map((p) => p.name),
      })),
    };
  }

  /* ── get single (seller's own) ─────────────────────── */

  async getMyProduct(sellerId: number, productId: number) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: {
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
          },
        },
      },
    });

    if (!product) throw new NotFoundException('Produk tidak ditemukan');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    return product;
  }

  /* ── update ────────────────────────────────────────── */

  async updateProduct(
    sellerId: number,
    productId: number,
    dto: UpdateProductDto,
  ) {
    await this.ensureSellerVerified(sellerId);

    const existing = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: { select: { id: true, isActive: true } },
      },
    });

    if (!existing) throw new NotFoundException('Produk tidak ditemukan');
    if (existing.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    if (dto.status === ProductStatus.ACTIVE) {
      if (existing.status === ProductStatus.REJECTED) {
        throw new ForbiddenException(
          'Produk yang ditolak admin tidak dapat ditayangkan kembali',
        );
      }
      const hasActiveVariant = existing.variants.some((v) => v.isActive);
      if (!hasActiveVariant) {
        throw new BadRequestException(
          'Minimal harus ada 1 varian aktif sebelum produk dapat ditayangkan',
        );
      }
    }

    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) throw new BadRequestException('Kategori tidak ditemukan');
    }

    let slug = existing.slug;
    if (dto.name && dto.name.trim() !== existing.name) {
      const baseSlug = this.slugify(dto.name) || 'produk';
      slug = baseSlug;
      let suffix = 0;
      while (true) {
        const conflict = await this.prisma.product.findUnique({
          where: { slug },
        });
        if (!conflict || conflict.id === productId) break;
        suffix++;
        slug = `${baseSlug}-${suffix}`;
      }
    }

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: {
        ...(dto.name ? { name: dto.name.trim(), slug } : {}),
        ...(dto.catalogKey
          ? { catalogKey: dto.catalogKey.trim().toLowerCase() }
          : {}),
        ...(dto.categoryId ? { categoryId: dto.categoryId } : {}),
        ...(dto.description ? { description: dto.description.trim() } : {}),
        ...(dto.warrantyDays !== undefined
          ? { warrantyDays: dto.warrantyDays }
          : {}),
        ...(dto.affiliateCommissionPercent !== undefined
          ? { affiliateCommissionPercent: dto.affiliateCommissionPercent }
          : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
      include: {
        variants: {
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
          },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    await this.invalidateCatalogCache();
    return updated;
  }

  async publishProduct(sellerId: number, productId: number) {
    await this.ensureSellerVerified(sellerId);

    const existing = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: { select: { id: true, isActive: true } },
      },
    });

    if (!existing) throw new NotFoundException('Produk tidak ditemukan');
    if (existing.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }
    if (existing.status === ProductStatus.REJECTED) {
      throw new ForbiddenException(
        'Produk yang ditolak admin tidak dapat ditayangkan kembali',
      );
    }

    const hasActiveVariant = existing.variants.some((v) => v.isActive);
    if (!hasActiveVariant) {
      throw new BadRequestException(
        'Minimal harus ada 1 varian aktif sebelum produk dapat ditayangkan',
      );
    }

    const published = await this.prisma.product.update({
      where: { id: productId },
      data: { status: ProductStatus.ACTIVE },
      include: {
        variants: {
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
          },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    await this.invalidateCatalogCache();
    return published;
  }

  /* ── variant management ────────────────────────────── */

  async addVariant(sellerId: number, productId: number, dto: CreateVariantDto) {
    await this.ensureSellerVerified(sellerId);

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true },
    });

    if (!product) throw new NotFoundException('Produk tidak ditemukan');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    const createdVariant = await this.prisma.productVariant.create({
      data: {
        productId,
        name: dto.name.trim(),
        price: dto.price,
      },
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
      },
    });
    await this.invalidateCatalogCache();
    return createdVariant;
  }

  async updateVariantById(
    sellerId: number,
    variantId: number,
    dto: UpdateVariantDto,
  ) {
    await this.ensureSellerVerified(sellerId);

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: { select: { id: true, sellerId: true, status: true } } },
    });

    if (!variant) {
      throw new NotFoundException('Varian produk tidak ditemukan');
    }
    if (variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Varian ini bukan milik toko Anda');
    }

    return this.updateVariant(sellerId, variant.product.id, variantId, dto);
  }

  async updateVariant(
    sellerId: number,
    productId: number,
    variantId: number,
    dto: UpdateVariantDto,
  ) {
    await this.ensureSellerVerified(sellerId);

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: { select: { id: true, sellerId: true, status: true } } },
    });

    if (!variant || variant.product.id !== productId) {
      throw new NotFoundException('Varian produk tidak ditemukan');
    }
    if (variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Varian ini bukan milik toko Anda');
    }

    if (dto.isActive === false && variant.product.status === ProductStatus.ACTIVE) {
      const otherActive = await this.prisma.productVariant.count({
        where: {
          productId,
          id: { not: variantId },
          isActive: true,
        },
      });
      if (otherActive === 0) {
        throw new BadRequestException(
          'Produk aktif wajib memiliki minimal 1 varian aktif',
        );
      }
    }

    const updatedVariant = await this.prisma.productVariant.update({
      where: { id: variantId },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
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
      },
    });
    await this.invalidateCatalogCache();
    return updatedVariant;
  }

  /* ── delete (soft = set HIDDEN) ────────────────────── */

  async deleteProduct(sellerId: number, productId: number) {
    const existing = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, sellerId: true },
    });

    if (!existing) throw new NotFoundException('Produk tidak ditemukan');
    if (existing.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    await this.prisma.product.update({
      where: { id: productId },
      data: { status: ProductStatus.HIDDEN },
    });
    await this.invalidateCatalogCache();

    return { message: 'Produk berhasil disembunyikan' };
  }

  /* ── upload stock ──────────────────────────────────── */

  private async saveStockLines(variantId: number, rawLines: string[]) {
    const received = rawLines.length;
    const trimmedLines = rawLines.map((line) => line.trim());
    const nonEmptyLines = trimmedLines.filter((line) => line.length > 0);
    const emptySkipped = received - nonEmptyLines.length;

    if (nonEmptyLines.length === 0) {
      throw new BadRequestException('Tidak ada kode stok valid');
    }

    const uniqueCodes = [...new Set(nonEmptyLines)];
    const hashes = uniqueCodes.map((c) => this.hashCode(c));
    const existing = await this.prisma.stockItem.findMany({
      where: {
        variantId,
        codeHash: { in: hashes },
      },
      select: { codeHash: true },
    });
    const existingSet = new Set(existing.map((e) => e.codeHash));

    const encKey = this.configService?.get<string>('STOCK_ENCRYPTION_KEY');
    const newItems = uniqueCodes
      .filter((c) => !existingSet.has(this.hashCode(c)))
      .map((code) => ({
        variantId,
        codeEncrypted: encryptStockCode(code, encKey),
        codeHash: this.hashCode(code),
        status: StockStatus.AVAILABLE,
      }));

    if (newItems.length > 0) {
      await this.prisma.stockItem.createMany({ data: newItems });
      await this.invalidateCatalogCache();
    }

    const availableStockCount = await this.prisma.stockItem.count({
      where: {
        variantId,
        status: StockStatus.AVAILABLE,
      },
    });

    const duplicatesSkipped = nonEmptyLines.length - newItems.length;

    return {
      received,
      emptySkipped,
      added: newItems.length,
      duplicatesSkipped,
      skipped: emptySkipped + duplicatesSkipped,
      availableStockCount,
      message:
        newItems.length > 0
          ? `${newItems.length} kode stok berhasil ditambahkan`
          : 'Semua kode sudah ada di stok',
    };
  }

  async uploadStock(sellerId: number, dto: UploadStockDto) {
    await this.ensureSellerVerified(sellerId);

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: dto.variantId },
      include: {
        product: { select: { sellerId: true } },
      },
    });

    if (!variant) throw new NotFoundException('Varian produk tidak ditemukan');
    if (variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Varian ini bukan milik toko Anda');
    }

    return this.saveStockLines(dto.variantId, dto.codes);
  }

  async uploadStockFromTxtFile(
    sellerId: number,
    variantId: number,
    file: Express.Multer.File,
  ) {
    await this.ensureSellerVerified(sellerId);

    const ext = file.originalname?.toLowerCase().endsWith('.txt');
    const allowedMime =
      !file.mimetype ||
      file.mimetype === 'text/plain' ||
      file.mimetype === 'application/octet-stream';
    if (!ext || !allowedMime) {
      throw new BadRequestException('Berkas wajib berformat teks biasa (.txt)');
    }
    if (file.size > MAX_STOCK_FILE_SIZE_BYTES) {
      throw new BadRequestException('Ukuran berkas maksimal 5 MB');
    }
    if (file.buffer.includes(0)) {
      throw new BadRequestException('Berkas bukan teks biasa (.txt) yang valid');
    }

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: { select: { sellerId: true } },
      },
    });

    if (!variant) throw new NotFoundException('Varian produk tidak ditemukan');
    if (variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Varian ini bukan milik toko Anda');
    }

    const textContent = file.buffer.toString('utf8').replace(/^\uFEFF/, '');
    const rawLines = textContent.split(/\r?\n/);

    return this.saveStockLines(variantId, rawLines);
  }

  async listVariantStockItems(sellerId: number, variantId: number) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: { select: { sellerId: true } },
      },
    });

    if (!variant) throw new NotFoundException('Varian produk tidak ditemukan');
    if (variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Varian ini bukan milik toko Anda');
    }

    const items = await this.prisma.stockItem.findMany({
      where: { variantId },
      orderBy: [{ status: 'asc' }, { id: 'desc' }],
      take: 100,
      select: {
        id: true,
        codeEncrypted: true,
        status: true,
        uploadedAt: true,
        soldAt: true,
      },
    });

    const encKey = this.configService?.get<string>('STOCK_ENCRYPTION_KEY');

    return {
      variantId,
      items: items.map((item) => {
        let preview = '****';
        try {
          preview = maskStockCode(decryptStockCode(item.codeEncrypted, encKey));
        } catch {
          preview = '****';
        }
        return {
          id: item.id,
          codePreview: preview,
          status: item.status,
          uploadedAt: item.uploadedAt.toISOString(),
          soldAt: item.soldAt?.toISOString() ?? null,
        };
      }),
    };
  }

  async deleteAvailableStockItem(sellerId: number, stockId: number) {
    await this.ensureSellerVerified(sellerId);

    const stockItem = await this.prisma.stockItem.findUnique({
      where: { id: stockId },
      include: {
        variant: {
          include: {
            product: { select: { sellerId: true } },
          },
        },
      },
    });

    if (!stockItem) throw new NotFoundException('Item stok tidak ditemukan');
    if (stockItem.variant.product.sellerId !== sellerId) {
      throw new ForbiddenException('Stok ini bukan milik toko Anda');
    }
    if (stockItem.status !== StockStatus.AVAILABLE) {
      throw new BadRequestException(
        'Stok yang sudah dikunci pesanan atau terjual tidak dapat dihapus',
      );
    }

    await this.prisma.stockItem.delete({ where: { id: stockId } });
    await this.invalidateCatalogCache();

    return { deletedId: stockId, message: 'Item stok berhasil dihapus' };
  }

  /* ── get stock for a product ───────────────────────── */

  async getStock(sellerId: number, productId: number) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true },
    });

    if (!product) throw new NotFoundException('Produk tidak ditemukan');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    const variants = await this.prisma.productVariant.findMany({
      where: { productId },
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
      },
    });

    return { productId, variants };
  }

  /* ── product images ────────────────────────────────── */

  private detectProductImageExt(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return 'jpg';
    }
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return 'png';
    }
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }
    return null;
  }

  private async removeStoredProductImage(imageUrl?: string | null) {
    if (!imageUrl) return;
    const filename = path.basename(imageUrl);
    if (!filename) return;
    const resolved = path.resolve(PRODUCT_IMAGE_UPLOAD_DIR, filename);
    if (!resolved.startsWith(PRODUCT_IMAGE_UPLOAD_DIR)) return;
    await fs.unlink(resolved).catch(() => undefined);
  }

  async uploadProductImage(
    sellerId: number,
    productId: number,
    file: Express.Multer.File,
  ) {
    await this.ensureSellerVerified(sellerId);

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, sellerId: true, imageUrl: true },
    });

    if (!product) throw new NotFoundException('Produk tidak ditemukan');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    if (!ALLOWED_PRODUCT_IMAGE_MIMES.has(file.mimetype)) {
      throw new BadRequestException(
        'Format gambar produk harus JPG, PNG, atau WebP',
      );
    }
    if (file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
      throw new BadRequestException('Ukuran gambar produk maksimal 5 MB');
    }

    const ext = this.detectProductImageExt(file.buffer);
    if (!ext) {
      throw new BadRequestException(
        'Isi berkas bukan gambar JPG, PNG, atau WebP yang valid',
      );
    }

    await fs.mkdir(PRODUCT_IMAGE_UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    const targetPath = path.join(PRODUCT_IMAGE_UPLOAD_DIR, filename);
    await fs.writeFile(targetPath, file.buffer);

    const newImageUrl = `/api/products/images/${filename}`;
    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: { imageUrl: newImageUrl },
      select: { id: true, imageUrl: true },
    });

    await this.removeStoredProductImage(product.imageUrl);
    await this.invalidateCatalogCache();

    return updated;
  }

  async deleteProductImage(sellerId: number, productId: number) {
    await this.ensureSellerVerified(sellerId);

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, sellerId: true, imageUrl: true },
    });

    if (!product) throw new NotFoundException('Produk tidak ditemukan');
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Produk ini bukan milik toko Anda');
    }

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: { imageUrl: null },
      select: { id: true, imageUrl: true },
    });

    await this.removeStoredProductImage(product.imageUrl);
    await this.invalidateCatalogCache();

    return updated;
  }

  async getProductImageFile(filename: string): Promise<string> {
    const clean = path.basename(filename);
    if (!clean || clean !== filename) {
      throw new NotFoundException('Gambar produk tidak ditemukan');
    }

    const resolved = path.resolve(PRODUCT_IMAGE_UPLOAD_DIR, clean);
    if (!resolved.startsWith(PRODUCT_IMAGE_UPLOAD_DIR)) {
      throw new NotFoundException('Gambar produk tidak ditemukan');
    }

    try {
      await fs.access(resolved);
    } catch {
      throw new NotFoundException('Gambar produk tidak ditemukan');
    }

    return resolved;
  }
}
