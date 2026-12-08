import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { DUMMY_TOPUP_PRODUCTS } from "@/lib/dummy-data";
import { formatRupiah } from "@/lib/utils";
import { TOPUP_CATEGORIES } from "../../page";
import { TopupOrderForm } from "@/components/topup/TopupOrderForm";
import { ArrowLeft, Zap, ShieldCheck } from "lucide-react";

interface PageProps {
  params: Promise<{ kategori: string; sku: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { sku } = await params;
  const product = DUMMY_TOPUP_PRODUCTS.find(
    (p) => p.buyerSkuCode.toLowerCase() === sku.toLowerCase()
  );
  if (!product) return { title: "Produk Topup Tidak Ditemukan | LootGim" };

  return {
    title: `Beli ${product.productName} Murah & Cepat | LootGim`,
    description: `Isi ${product.productName} instan 24 jam dengan harga ${formatRupiah(product.price)}.`,
  };
}

export default async function TopupSkuPage({ params }: PageProps) {
  const { kategori, sku } = await params;

  const currentCat = TOPUP_CATEGORIES.find((c) => c.slug === kategori);
  const product = DUMMY_TOPUP_PRODUCTS.find(
    (p) => p.buyerSkuCode.toLowerCase() === sku.toLowerCase()
  );

  if (!currentCat || !product) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-screen-md px-4 py-8 sm:px-6">
      <Link
        href={`/topup/${kategori}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 mb-6 cursor-pointer"
      >
        <ArrowLeft size={16} />
        Kembali ke {currentCat.name}
      </Link>

      <div className="flex flex-col gap-6">
        {/* Product summary header */}
        <section
          aria-labelledby="product-info-title"
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-brand-700 font-semibold tracking-wider uppercase block mb-1">
                {product.category} &bull; {product.brand}
              </span>
              <h1 id="product-info-title" className="text-xl font-bold text-text-primary">
                {product.productName}
              </h1>
              <span className="font-mono text-xs text-text-secondary mt-1 block">
                SKU: {product.buyerSkuCode}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-text-secondary block">Harga</span>
              <span className="text-2xl font-bold text-brand-700">
                {formatRupiah(product.price)}
              </span>
            </div>
          </div>
        </section>

        {/* Order Form */}
        <TopupOrderForm product={product} categorySlug={kategori} />
      </div>
    </div>
  );
}

