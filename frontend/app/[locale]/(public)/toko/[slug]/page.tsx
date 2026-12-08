import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ShieldCheck,
  Star,
  ShoppingBag,
  Package,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPublicStoreBySlug } from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { ProductCard } from "@/components/catalog/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const data = await getPublicStoreBySlug(slug);
    if (!data) return { title: "Toko tidak ditemukan | LootGim" };
    return {
      title: `${data.seller.storeName} | Toko LootGim`,
      description: `Produk digital dari ${data.seller.storeName}. Rating ${data.seller.ratingAvg}, ${data.seller.soldCount.toLocaleString("id-ID")} transaksi berhasil.`,
    };
  } catch {
    return { title: "Toko | LootGim" };
  }
}

export default async function TokoPage({ params }: PageProps) {
  const { slug } = await params;

  let data = null;
  try {
    data = await getPublicStoreBySlug(slug);
  } catch {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-12 text-center">
        <p className="text-sm font-semibold text-status-error">
          Gagal memuat halaman toko dari server.
        </p>
      </div>
    );
  }

  if (!data) notFound();

  const { seller, products } = data;

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center gap-1.5 text-sm text-text-secondary">
          <li>
            <Link
              href="/katalog"
              className="hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-700 rounded cursor-pointer"
            >
              Katalog
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-text-primary font-medium" aria-current="page">
            {seller.storeName}
          </li>
        </ol>
      </nav>

      {/* Seller profile card */}
      <section
        aria-labelledby="seller-heading"
        className="mb-8 rounded-card border border-surface-border bg-surface-card shadow-card p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <div
            aria-hidden="true"
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand-100 text-3xl font-bold text-brand-700 self-center sm:self-start"
          >
            {seller.storeName.charAt(0)}
          </div>

          <div className="flex flex-1 flex-col gap-3 min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1
                  id="seller-heading"
                  className="text-xl font-bold text-text-primary"
                >
                  {seller.storeName}
                </h1>
                {seller.verifiedBadge && (
                  <Badge variant="info">
                    <ShieldCheck size={12} aria-hidden="true" />
                    Terverifikasi
                  </Badge>
                )}
                {seller.status === "PENDING" && (
                  <Badge variant="warning">Menunggu verifikasi</Badge>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-sm">
              <div className="flex flex-col gap-0.5">
                <dt className="text-text-secondary text-xs">Rating</dt>
                <dd className="flex items-center gap-1 font-semibold text-text-primary">
                  <Star
                    size={13}
                    className="fill-status-warning text-status-warning"
                    aria-hidden="true"
                  />
                  {seller.ratingAvg.toFixed(1)}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-text-secondary text-xs">Total terjual</dt>
                <dd className="flex items-center gap-1 font-semibold text-text-primary">
                  <ShoppingBag size={13} aria-hidden="true" />
                  {seller.soldCount.toLocaleString("id-ID")} transaksi
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-text-secondary text-xs">Produk aktif</dt>
                <dd className="flex items-center gap-1 font-semibold text-text-primary">
                  <Package size={13} aria-hidden="true" />
                  {products.length} produk
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Products */}
      <section aria-labelledby="products-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="products-heading"
            className="text-base font-semibold text-text-primary"
          >
            Produk dari {seller.storeName}
          </h2>
          {products.length > 0 && (
            <span className="text-sm text-text-secondary">
              {products.length} produk
            </span>
          )}
        </div>

        {products.length === 0 ? (
          <EmptyState
            variant="default"
            title="Penjual belum memiliki produk aktif"
            description="Kunjungi kembali nanti atau cari produk dari penjual lain."
          />
        ) : (
          <ul
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            role="list"
          >
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  fromLabel="Mulai"
                  soldLabel="terjual"
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {!seller.verifiedBadge && (
        <p className="mt-6 text-xs text-text-secondary text-center">
          Penjual ini belum melalui proses verifikasi. Lanjutkan transaksi dengan bijak.
        </p>
      )}
    </div>
  );
}
