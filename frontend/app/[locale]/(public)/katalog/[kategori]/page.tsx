import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { CatalogFilter, type FilterState } from "@/components/catalog/CatalogFilter";
import { ProductCard } from "@/components/catalog/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCategories, getPublicProducts, type PublicProductCardItem } from "@/lib/api";
import { AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ kategori: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getString(v: string | string[] | undefined): string {
  return typeof v === "string" ? v : "";
}

function buildFilters(raw: Record<string, string | string[] | undefined>): FilterState {
  return {
    minPrice: getString(raw.minHarga),
    maxPrice: getString(raw.maxHarga),
    minRating: getString(raw.rating),
    sort: getString(raw.urut) || "terlaris",
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { kategori } = await params;
  try {
    const categories = await getCategories("MARKETPLACE");
    const category = categories.find((c) => c.slug === kategori);
    if (!category) {
      return { title: "Kategori tidak ditemukan | LootGim" };
    }
    return {
      title: `${category.name} | Katalog LootGim`,
      description: `Jual beli produk digital ${category.name} dari penjual terpercaya. Harga terbaik, proses instan di LootGim.`,
    };
  } catch {
    return { title: "Katalog Kategori | LootGim" };
  }
}

export default async function KategoriPage({ params, searchParams }: PageProps) {
  const { kategori } = await params;
  const raw = await searchParams;
  const filters = buildFilters(raw);

  let categories = [];
  try {
    categories = await getCategories("MARKETPLACE");
  } catch {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-12 text-center">
        <p className="text-sm font-semibold text-status-error">
          Tidak dapat memuat kategori dari server.
        </p>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === kategori);
  if (!category) {
    notFound();
  }

  let products: PublicProductCardItem[] = [];
  let total = 0;
  let fetchError = false;

  try {
    const res = await getPublicProducts({
      category: kategori,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minRating: filters.minRating,
      sort: filters.sort,
      take: 48,
    });
    products = res.items;
    total = res.total;
  } catch {
    fetchError = true;
  }

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4">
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
            {category.name}
          </li>
        </ol>
      </nav>

      {/* Page heading */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">{category.name}</h1>
        <p className="mt-1 text-sm text-text-secondary">
          {fetchError ? "Gagal memuat produk" : `${total} produk ditemukan`}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-start gap-4 lg:gap-6">
        {/* Filter sidebar */}
        <CatalogFilter initialFilters={filters} />

        {/* Product grid */}
        <section className="w-full flex-1 min-w-0" aria-label={`Produk ${category.name}`}>
          {fetchError ? (
            <div
              role="alert"
              className="rounded-card border border-status-error/30 bg-red-50/60 p-8 text-center space-y-2"
            >
              <AlertCircle
                size={28}
                className="text-status-error mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-text-primary">
                Gagal memuat produk kategori ini.
              </p>
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              variant="search"
              title={`Belum ada produk di kategori ${category.name}`}
              description="Coba kategori lain atau hapus filter yang aktif."
            />
          ) : (
            <ul
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
              role="list"
            >
              {products.map((product) => (
                <li key={product.id} className="h-full">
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
      </div>
    </div>
  );
}
