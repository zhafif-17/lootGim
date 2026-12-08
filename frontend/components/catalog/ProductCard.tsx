import { Star, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/Badge";
import { resolveMediaUrl, type PublicProductCardItem } from "@/lib/api";
import { formatRupiah, cn } from "@/lib/utils";
import { Cpu, Gamepad2, Monitor, Package } from "lucide-react";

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
        width={400}
        height={400}
        className="aspect-square w-full object-cover rounded-t-card bg-brand-50"
      />
    );
  }
  const Icon = categoryIcons[categorySlug] ?? Package;
  return (
    <div
      className="flex aspect-square w-full items-center justify-center bg-brand-50 rounded-t-card"
      role="img"
      aria-label={alt}
    >
      <Icon size={36} className="text-brand-300" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}

interface ProductCardProps {
  product: PublicProductCardItem;
  fromLabel: string;
  soldLabel: string;
}

export function ProductCard({ product, fromLabel, soldLabel }: ProductCardProps) {
  const variantPrices = product.variants.map((v) => v.price);
  const lowestPrice =
    variantPrices.length > 0
      ? Math.min(...variantPrices)
      : (product.baseMinPrice ?? product.minPrice ?? 0);
  const flashVariant = product.variants.find((v) => v.flashPrice !== undefined);
  const hasFlash = !!flashVariant || product.flashPrice != null;
  const flashPrice = flashVariant?.flashPrice ?? product.flashPrice ?? lowestPrice;
  const filled = Math.round(product.ratingAvg);

  return (
    <Link
      href={`/produk/${product.slug}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-card border border-surface-border",
        "bg-surface-card shadow-card cursor-pointer",
        "hover:border-brand-300 transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1"
      )}
    >
      {/* Image */}
      <div className="relative overflow-hidden rounded-t-card">
        <ProductImagePlaceholder
          categorySlug={product.categorySlug}
          imageUrl={product.imageUrl}
          alt={product.name}
        />
        {hasFlash && (
          <span className="absolute left-2 top-2">
            <Badge variant="error">Flash Sale</Badge>
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <p className="line-clamp-2 text-sm font-medium text-text-primary leading-snug">
          {product.name}
        </p>

        <Badge variant="neutral" className="self-start mt-0.5 text-[11px]">
          {product.categoryName}
        </Badge>

        {/* Price */}
        <div className="mt-auto pt-2 min-h-[3rem]">
          {hasFlash ? (
            <>
              <p className="text-sm sm:text-base font-bold text-status-error">
                {formatRupiah(flashPrice)}
              </p>
              <p className="text-xs text-text-secondary line-through">
                {formatRupiah(lowestPrice)}
              </p>
            </>
          ) : (
            <p className="text-sm sm:text-base font-bold text-brand-700">
              {fromLabel} {formatRupiah(lowestPrice)}
            </p>
          )}
        </div>

        {/* Rating + sold */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5" aria-label={`Rating ${product.ratingAvg}`}>
          <div className="flex items-center gap-1">
            <div className="flex" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  size={11}
                  className={i < filled ? "fill-status-warning text-status-warning" : "text-surface-border"}
                />
              ))}
            </div>
            <span className="text-xs text-text-secondary">
              {product.ratingAvg.toFixed(1)}
            </span>
          </div>
          <span className="text-xs text-text-secondary">
            {product.soldCount.toLocaleString("id-ID")} {soldLabel}
          </span>
        </div>

        {/* Seller */}
        {product.sellerVerified && (
          <div className="flex items-center gap-1 mt-0.5">
            <ShieldCheck size={12} className="text-status-info shrink-0" aria-hidden="true" />
            <span className="text-xs text-text-secondary truncate">{product.sellerName}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
