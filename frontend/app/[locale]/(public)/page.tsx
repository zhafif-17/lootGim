import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  Cpu,
  Gamepad2,
  Monitor,
  Package,
  Star,
  ShieldCheck,
  ArrowRight,
  Zap,
} from "lucide-react";
import { BannerCarousel, type HomeBannerSlide } from "@/components/home/BannerCarousel";
import { Countdown } from "@/components/ui/Countdown";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link } from "@/i18n/navigation";
import { getHomepageData, resolveMediaUrl, type HomepageData } from "@/lib/api";
import { formatRupiah, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "LootGim - Marketplace Produk Digital Terpercaya",
  description:
    "Beli akun langganan, voucher game, lisensi software, dan top-up pulsa dengan aman. Dana ditahan sampai produk diterima. Kode dikirim otomatis.",
};

const categoryIcons: Record<string, React.ElementType> = {
  "ai-tools": Cpu,
  game: Gamepad2,
  software: Monitor,
  lainnya: Package,
};

const DEFAULT_HERO_BANNER: HomeBannerSlide[] = [
  {
    id: 0,
    title: "Marketplace Produk Digital Terpercaya",
    subtitle:
      "Beli lisensi software, voucher game, dan akun digital. Dana ditahan aman di escrow sampai kode diterima.",
    bgClass: "bg-brand-800",
    cta: {
      label: "Buka Katalog Produk",
      href: "/katalog",
    },
  },
];

function ProductImagePlaceholder({
  categorySlug,
  imageUrl,
  alt,
  className,
}: {
  categorySlug: string;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}) {
  const resolved = resolveMediaUrl(imageUrl);
  if (resolved) {
    return (
      <img
        src={resolved}
        alt={alt}
        width={480}
        height={480}
        className={cn(
          "object-cover bg-brand-50",
          className ?? "aspect-square w-full"
        )}
      />
    );
  }
  const Icon = categoryIcons[categorySlug] ?? Package;
  return (
    <div
      className={cn(
        "flex items-center justify-center bg-brand-50",
        className ?? "aspect-square w-full"
      )}
      aria-label={alt}
      role="img"
    >
      <Icon
        size={40}
        className="text-brand-300"
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </div>
  );
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-1" aria-label={`Rating ${rating} dari 5`}>
      <div className="flex" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            size={12}
            className={
              i < filled
                ? "fill-status-warning text-status-warning"
                : "text-surface-border"
            }
          />
        ))}
      </div>
      <span className="text-xs text-text-secondary">
        {rating.toFixed(1)}{" "}
        <span className="hidden sm:inline">({count})</span>
      </span>
    </div>
  );
}

function SectionHeader({
  title,
  linkHref,
  linkLabel,
}: {
  title: string;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 mb-5">
      <h2 className="text-xl font-bold text-text-primary md:text-2xl">{title}</h2>
      {linkHref && linkLabel && (
        <Link
          href={linkHref}
          className={cn(
            "flex items-center gap-1 text-sm font-medium text-brand-700",
            "hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700",
            "focus-visible:outline-offset-2 rounded transition-colors duration-150",
            "shrink-0 cursor-pointer"
          )}
        >
          {linkLabel}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const t = await getTranslations();

  let data: HomepageData = {
    banners: [],
    categories: [],
    bestSellers: [],
    flashSales: [],
    featuredStores: [],
  };

  try {
    data = await getHomepageData();
  } catch {
    // Fallback to empty collections if backend is temporarily unreachable
  }

  const bannerSlides: HomeBannerSlide[] =
    data.banners.length > 0
      ? data.banners.map((b) => ({
          id: b.id,
          title: b.title,
          linkUrl: b.linkUrl,
          bgClass: "bg-brand-800",
        }))
      : DEFAULT_HERO_BANNER;

  const flashSaleEnd = data.flashSales[0]?.endsAt ?? null;

  return (
    <>
      {/* Banner */}
      <BannerCarousel banners={bannerSlides} />

      {/* Flash Sale (only shown when active flash sales exist) */}
      {data.flashSales.length > 0 && flashSaleEnd && (
        <section
          aria-label="Flash Sale"
          className="border-y border-status-error/20 bg-red-50 py-8"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Zap
                  size={20}
                  className="fill-status-error text-status-error"
                  aria-hidden="true"
                />
                <h2 className="text-xl font-bold text-status-error md:text-2xl">
                  {t("home.flashSale")}
                </h2>
              </div>
              <Countdown
                endsAt={flashSaleEnd}
                serverTime={data.serverTime}
                label={t("home.endsIn")}
                className="ml-2"
              />
              <div className="flex-1" />
              <Link
                href="/katalog"
                className="flex items-center gap-1 text-sm font-medium text-status-error hover:opacity-80 focus-visible:outline-2 focus-visible:outline-status-error focus-visible:outline-offset-2 rounded transition-opacity cursor-pointer"
              >
                Lihat semua
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {data.flashSales.map((item) => {
                const discount = Math.round(
                  ((item.normalPrice - item.salePrice) / item.normalPrice) * 100
                );
                return (
                  <Link
                    key={item.id}
                    href={`/produk/${item.productSlug}`}
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-card border border-surface-border",
                      "bg-surface-card shadow-card cursor-pointer",
                      "hover:border-brand-300 transition-colors duration-150",
                      "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1"
                    )}
                  >
                    <div className="relative overflow-hidden rounded-t-card">
                      <ProductImagePlaceholder
                        categorySlug={item.categorySlug}
                        imageUrl={item.imageUrl}
                        alt={item.productName}
                      />
                      <span className="absolute left-2 top-2">
                        <Badge variant="error">-{discount}%</Badge>
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1 p-3">
                      <p className="line-clamp-2 text-sm font-medium text-text-primary leading-snug">
                        {item.productName}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {item.variantName}
                      </p>
                      <div className="mt-auto pt-2">
                        <p className="text-base font-bold text-status-error">
                          {formatRupiah(item.salePrice)}
                        </p>
                        <p className="text-xs text-text-secondary line-through">
                          {formatRupiah(item.normalPrice)}
                        </p>
                      </div>
                      <div className="mt-1">
                        <StarRating
                          rating={item.ratingAvg}
                          count={item.reviewCount}
                        />
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {item.soldCount.toLocaleString("id-ID")}{" "}
                          {t("catalog.sold")}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      {data.categories.length > 0 && (
        <section aria-label="Kategori produk" className="py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader title={t("home.categories")} />
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
              {data.categories.map((cat) => {
                const Icon = categoryIcons[cat.slug] ?? Package;
                return (
                  <Link
                    key={cat.slug}
                    href={`/katalog/${cat.slug}`}
                    className={cn(
                      "group flex items-center gap-3 rounded-card border border-surface-border",
                      "bg-surface-card px-3.5 py-3 sm:px-4 sm:py-3.5 text-left shadow-card cursor-pointer",
                      "hover:border-brand-300 hover:bg-brand-50 active:bg-brand-100/70 transition-colors duration-150",
                      "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
                      "min-h-[44px]"
                    )}
                  >
                    <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-brand-100">
                      <Icon
                        size={20}
                        className="text-brand-700"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text-primary leading-snug">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {cat.productCount} produk
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Featured Stores (only shown when active sponsors exist) */}
      {data.featuredStores.length > 0 && (
        <section
          aria-label="Toko Unggulan"
          className="border-t border-surface-border bg-surface-bg py-10"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              title={t("home.featuredStores")}
              linkHref="/katalog"
              linkLabel="Semua produk"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {data.featuredStores.map((slot) => (
                <Link
                  key={slot.id}
                  href={`/toko/${slot.sellerSlug}`}
                  className={cn(
                    "flex items-start gap-4 rounded-card border border-surface-border",
                    "bg-surface-card p-4 shadow-card cursor-pointer",
                    "hover:border-brand-300 transition-colors duration-150",
                    "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1"
                  )}
                >
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-700"
                    aria-hidden="true"
                  >
                    <span className="text-xl font-bold text-white">
                      {slot.sellerName.charAt(0)}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="font-medium text-text-primary truncate">
                        {slot.sellerName}
                      </p>
                      {slot.verified && (
                        <div className="flex items-center gap-1 shrink-0">
                          <ShieldCheck
                            size={14}
                            className="text-status-info"
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-status-info">
                            {t("product.verified")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
                      <Star
                        size={12}
                        className="fill-status-warning text-status-warning"
                        aria-hidden="true"
                      />
                      {slot.rating.toFixed(1)}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge variant="brand">{t("home.sponsored")}</Badge>
                      {slot.topProductNames.slice(0, 2).map((name) => (
                        <Badge key={name} variant="neutral">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers / Latest Active Products */}
      <section aria-label="Produk Terlaris" className="py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader
            title={t("home.bestSellers")}
            linkHref="/katalog"
            linkLabel="Lihat semua"
          />

          {data.bestSellers.length === 0 ? (
            <div className="rounded-card border border-surface-border bg-surface-card">
              <EmptyState
                variant="default"
                title="Belum ada produk aktif di katalog"
                description="Penjual terverifikasi dapat menambahkan dan menayangkan produk digital dari dashboard penjual."
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {data.bestSellers.map((product, idx) => {
                const lowestPrice =
                  product.variants.length > 0
                    ? Math.min(...product.variants.map((v) => v.price))
                    : (product.minPrice ?? 0);
                const isFeature = idx === 0 && data.bestSellers.length >= 3;

                return (
                  <Link
                    key={product.id}
                    href={`/produk/${product.slug}`}
                    className={cn(
                      "group flex flex-col overflow-hidden rounded-card border border-surface-border",
                      "bg-surface-card shadow-card cursor-pointer",
                      "hover:border-brand-300 transition-colors duration-150",
                      "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
                      isFeature && "md:col-span-2 md:row-span-2"
                    )}
                  >
                    <div
                      className={cn(
                        "relative overflow-hidden rounded-t-card",
                        isFeature ? "aspect-square md:aspect-[4/3]" : "aspect-square"
                      )}
                    >
                      <ProductImagePlaceholder
                        categorySlug={product.categorySlug}
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full"
                      />
                      {isFeature && (
                        <span className="absolute left-2 top-2">
                          <Badge variant="brand">Terlaris #1</Badge>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-1 p-3">
                      <p
                        className={cn(
                          "font-medium text-text-primary leading-snug line-clamp-2",
                          isFeature ? "text-base" : "text-sm"
                        )}
                      >
                        {product.name}
                      </p>

                      <Badge variant="neutral" className="self-start mt-0.5">
                        {product.categoryName}
                      </Badge>

                      <div className="mt-auto pt-2 flex flex-col gap-1">
                        <p
                          className={cn(
                            "font-bold text-brand-700",
                            isFeature ? "text-lg" : "text-base"
                          )}
                        >
                          {t("catalog.from")} {formatRupiah(lowestPrice)}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <StarRating
                            rating={product.ratingAvg}
                            count={product.reviewCount}
                          />
                          <span className="text-xs text-text-secondary">
                            {product.soldCount.toLocaleString("id-ID")}{" "}
                            {t("catalog.sold")}
                          </span>
                        </div>

                        {product.sellerVerified && (
                          <div className="flex items-center gap-1">
                            <ShieldCheck
                              size={12}
                              className="text-status-info"
                              aria-hidden="true"
                            />
                            <span className="text-xs text-text-secondary truncate">
                              {product.sellerName}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
