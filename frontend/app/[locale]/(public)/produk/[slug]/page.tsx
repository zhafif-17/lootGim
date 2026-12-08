import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck, Store, Star, Package } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPublicProductBySlug, resolveMediaUrl } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { VariantSelector } from "@/components/product/VariantSelector";
import { ReviewList } from "@/components/product/ReviewList";
import { Cpu, Gamepad2, Monitor } from "lucide-react";

export const dynamic = "force-dynamic";

const categoryIcons: Record<string, React.ElementType> = {
  "ai-tools": Cpu,
  game: Gamepad2,
  software: Monitor,
  lainnya: Package,
};

function ProductImagePlaceholder({
  categorySlug,
  imageUrl,
  alt,
}: {
  categorySlug: string;
  imageUrl?: string | null;
  alt: string;
}) {
  const resolved = resolveMediaUrl(imageUrl);
  if (resolved) {
    return (
      <img
        src={resolved}
        alt={alt}
        width={480}
        height={480}
        fetchPriority="high"
        className="aspect-square w-full object-cover bg-brand-50 rounded-card border border-surface-border"
      />
    );
  }
  const Icon = categoryIcons[categorySlug] ?? Package;
  return (
    <div
      className="flex aspect-square w-full items-center justify-center bg-brand-50 rounded-card"
      role="img"
      aria-label={alt}
    >
      <Icon size={64} className="text-brand-300" strokeWidth={1.2} aria-hidden="true" />
    </div>
  );
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await getPublicProductBySlug(slug);
    if (!product) return { title: "Produk tidak ditemukan | LootGim" };

    const lowestPrice =
      product.variants.length > 0
        ? Math.min(...product.variants.map((v) => v.price))
        : 0;
    return {
      title: `${product.name} | LootGim`,
      description: `${product.description.slice(0, 155)}...`,
      openGraph: {
        title: `${product.name} | LootGim`,
        description: product.description.slice(0, 155),
      },
      other: {
        "product:price:amount": String(lowestPrice),
        "product:price:currency": "IDR",
      },
    };
  } catch {
    return { title: "Detail Produk | LootGim" };
  }
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;

  let product = null;
  try {
    product = await getPublicProductBySlug(slug);
  } catch {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-12 text-center">
        <p className="text-sm font-semibold text-status-error">
          Gagal memuat detail produk dari server. Pastikan backend aktif.
        </p>
      </div>
    );
  }

  if (!product) notFound();

  const lowestPrice =
    product.variants.length > 0
      ? Math.min(...product.variants.map((v) => v.price))
      : 0;
  const filled = Math.round(product.ratingAvg);

  // JSON-LD Product schema
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: lowestPrice,
      availability: product.variants.some((v) => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: product.sellerName },
    },
    aggregateRating:
      product.reviewCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.ratingAvg,
            reviewCount: product.reviewCount,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-text-secondary">
            <li>
              <Link
                href="/katalog"
                className="hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-700 rounded cursor-pointer"
              >
                Katalog
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/katalog/${product.categorySlug}`}
                className="hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-700 rounded cursor-pointer"
              >
                {product.categoryName}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-text-primary font-medium line-clamp-1" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Main grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
          {/* Left column */}
          <div className="flex flex-col gap-6">
            {/* Product image */}
            <div className="max-w-sm w-full self-start">
              <ProductImagePlaceholder
                categorySlug={product.categorySlug}
                imageUrl={product.imageUrl}
                alt={product.name}
              />
            </div>

            {/* Description */}
            <section aria-labelledby="desc-heading">
              <h2
                id="desc-heading"
                className="text-base font-semibold text-text-primary mb-2"
              >
                Deskripsi Produk
              </h2>
              <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                {product.description}
              </p>
            </section>

            {/* Warranty & commission info */}
            <section
              aria-labelledby="detail-heading"
              className="rounded-card border border-surface-border bg-surface-card p-4"
            >
              <h2
                id="detail-heading"
                className="text-sm font-semibold text-text-primary mb-3"
              >
                Detail Produk
              </h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-text-secondary">Kategori</dt>
                <dd className="text-text-primary font-medium">{product.categoryName}</dd>

                <dt className="text-text-secondary">Garansi</dt>
                <dd className="text-text-primary font-medium">
                  {product.warrantyDays} hari
                </dd>

                <dt className="text-text-secondary">Terjual</dt>
                <dd className="text-text-primary font-medium">
                  {product.soldCount.toLocaleString("id-ID")} transaksi
                </dd>

                <dt className="text-text-secondary">Komisi afiliasi</dt>
                <dd className="text-text-primary font-medium">
                  {product.affiliateCommissionPercent}%
                </dd>
              </dl>
            </section>

            {/* Other sellers comparison (same catalogKey) */}
            {product.otherOffers.length > 1 && (
              <section aria-labelledby="compare-heading">
                <h2
                  id="compare-heading"
                  className="text-base font-semibold text-text-primary mb-3"
                >
                  Bandingkan Penjual Lain ({product.otherOffers.length} penjual)
                </h2>
                <div className="rounded-card border border-surface-border bg-surface-card overflow-x-auto">
                  <table className="w-full text-left text-sm" role="table">
                    <thead>
                      <tr className="border-b border-surface-border bg-surface-bg/50 text-xs text-text-secondary">
                        <th className="py-2.5 px-4">Penjual</th>
                        <th className="py-2.5 px-4">Garansi</th>
                        <th className="py-2.5 px-4">Mulai Harga</th>
                        <th className="py-2.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border">
                      {product.otherOffers.map((offer) => {
                        const isCurrent = offer.productId === product.id;
                        return (
                          <tr key={offer.productId}>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-text-primary">
                                  {offer.sellerName}
                                </span>
                                {offer.sellerVerified && (
                                  <ShieldCheck
                                    size={13}
                                    className="text-status-info shrink-0"
                                    aria-label="Terverifikasi"
                                  />
                                )}
                              </div>
                              <span className="text-xs text-text-secondary">
                                {offer.ratingAvg.toFixed(1)} rating &middot; {offer.soldCount.toLocaleString("id-ID")} terjual
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">
                              {offer.warrantyDays} hari
                            </td>
                            <td className="py-3 px-4 font-bold text-brand-700 whitespace-nowrap">
                              {formatRupiah(offer.minPrice)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {isCurrent ? (
                                <Badge variant="brand">Sedang dilihat</Badge>
                              ) : (
                                <Link
                                  href={`/produk/${offer.productSlug}`}
                                  className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                                >
                                  Lihat penawaran
                                </Link>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Seller card */}
            <section aria-labelledby="seller-heading">
              <h2
                id="seller-heading"
                className="text-base font-semibold text-text-primary mb-3"
              >
                Penjual
              </h2>
              <Link
                href={`/toko/${product.sellerSlug}`}
                className={
                  "flex items-center gap-3 rounded-card border border-surface-border bg-surface-card p-4 " +
                  "hover:border-brand-300 transition-colors cursor-pointer " +
                  "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1"
                }
              >
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700"
                >
                  {product.sellerName.charAt(0)}
                </span>

                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-text-primary truncate">
                      {product.sellerName}
                    </span>
                    {product.sellerVerified && (
                      <span className="flex items-center gap-0.5 text-xs text-status-info">
                        <ShieldCheck size={13} aria-hidden="true" />
                        Terverifikasi
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-text-secondary">
                    <Star
                      size={11}
                      className="fill-status-warning text-status-warning"
                      aria-hidden="true"
                    />
                    {product.sellerStats.ratingAvg.toFixed(1)} rating &middot;{" "}
                    {product.sellerStats.soldCount.toLocaleString("id-ID")} terjual
                  </div>
                </div>

                <Store
                  size={18}
                  className="ml-auto shrink-0 text-text-secondary"
                  aria-hidden="true"
                />
              </Link>
            </section>

            {/* Reviews */}
            <section aria-labelledby="review-heading">
              <h2
                id="review-heading"
                className="text-base font-semibold text-text-primary mb-3"
              >
                Ulasan Pembeli
              </h2>
              <ReviewList
                reviews={product.reviews}
                ratingAvg={product.ratingAvg}
                reviewCount={product.reviewCount}
              />
            </section>
          </div>

          {/* Right column: sticky purchase panel */}
          <aside className="lg:sticky lg:top-20 h-fit" aria-label="Panel pembelian">
            <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-5 flex flex-col gap-4">
              {/* Product name & rating */}
              <div>
                <h1 className="text-lg font-bold text-text-primary leading-snug">
                  {product.name}
                </h1>
                <div
                  className="flex items-center gap-1.5 mt-1"
                  aria-label={`Rating ${product.ratingAvg} dari 5`}
                >
                  <span className="flex" aria-hidden="true">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        size={13}
                        className={
                          i < filled
                            ? "fill-status-warning text-status-warning"
                            : "text-surface-border fill-surface-border"
                        }
                      />
                    ))}
                  </span>
                  <span className="text-sm text-text-secondary">
                    {product.ratingAvg.toFixed(1)}
                  </span>
                  <span className="text-surface-border text-sm" aria-hidden="true">
                    &middot;
                  </span>
                  <span className="text-sm text-text-secondary">
                    {product.reviewCount} ulasan
                  </span>
                </div>
              </div>

              {/* Category badge */}
              <div>
                <Badge variant="neutral">{product.categoryName}</Badge>
              </div>

              {/* Variant selector (client) */}
              <VariantSelector
                product={{
                  id: product.id,
                  name: product.name,
                  slug: product.slug,
                  sellerId: product.sellerId,
                  sellerName: product.sellerName,
                  imageUrl: product.imageUrl ?? null,
                  warrantyDays: product.warrantyDays,
                  categorySlug: product.categorySlug,
                }}
                variants={product.variants}
                flashEndsAt={product.flashEndsAt}
                serverTime={product.serverTime}
              />

              {/* Warranty notice */}
              <p className="text-xs text-text-secondary text-center border-t border-surface-border pt-3">
                Garansi {product.warrantyDays} hari sejak kode dikirim.
                Kode dikirim otomatis ke email setelah pembayaran berhasil.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
