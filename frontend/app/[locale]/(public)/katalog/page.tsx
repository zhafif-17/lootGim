import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CatalogFilter, type FilterState } from "@/components/catalog/CatalogFilter";
import { ProductCard } from "@/components/catalog/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link } from "@/i18n/navigation";
import { getCategories, getPublicProducts, type PublicProductCardItem, type CategoryItem } from "@/lib/api";
import { AlertCircle, Search } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk | LootGim",
  description:
    "Temukan ribuan produk digital: akun game, voucher, software, dan AI tools dari penjual terpercaya di LootGim.",
};

interface PageProps {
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

export default async function KatalogPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  const filters = buildFilters(raw);
  const search = getString(raw.q) || getString(raw.search);
  const t = await getTranslations();

  let products: PublicProductCardItem[] = [];
  let total = 0;
  let categories: CategoryItem[] = [];
  let fetchError = false;

  try {
    const [prodRes, catRes] = await Promise.all([
      getPublicProducts({
        search: search || undefined,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        minRating: filters.minRating,
        sort: filters.sort,
        take: 48,
      }),
      getCategories("MARKETPLACE"),
    ]);
    products = prodRes.items;
    total = prodRes.total;
    categories = catRes;
  } catch {
    fetchError = true;
  }

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page heading & search bar */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {t("catalog.title")}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {fetchError
              ? "Gagal memuat katalog produk"
              : `${total} produk ditemukan${search ? ` untuk "${search}"` : ""}`}
          </p>
        </div>

        <form action="/katalog" method="GET" className="flex w-full sm:w-80 gap-2">
          <div className="relative flex-1">
            <label htmlFor="catalog-search-input" className="sr-only">
              Cari produk digital
            </label>
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search-input"
              name="q"
              type="search"
              defaultValue={search}
              placeholder="Cari produk atau software..."
              className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-700"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] rounded-btn bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800 transition-colors cursor-pointer"
          >
            Cari
          </button>
        </form>
      </div>

      {/* Category quick links */}
      {categories.length > 0 && (
        <nav aria-label="Kategori marketplace" className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/katalog"
            className="inline-flex min-h-[36px] items-center rounded-btn border border-brand-700 bg-brand-50 px-3.5 text-xs font-semibold text-brand-700 cursor-pointer"
          >
            Semua Kategori
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/katalog/${cat.slug}`}
              className="inline-flex min-h-[36px] items-center rounded-btn border border-surface-border bg-surface-card px-3.5 text-xs font-medium text-text-primary hover:border-brand-300 hover:bg-brand-50 transition-colors cursor-pointer"
            >
              {cat.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="flex flex-col lg:flex-row lg:items-start gap-4 lg:gap-6">
        {/* Filter sidebar / mobile drawer */}
        <CatalogFilter initialFilters={filters} />

        {/* Product grid */}
        <section className="w-full flex-1 min-w-0" aria-label="Daftar produk">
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
                Tidak dapat terhubung ke server katalog produk.
              </p>
              <p className="text-xs text-text-secondary">
                Pastikan server backend sedang berjalan lalu muat ulang halaman.
              </p>
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              variant="search"
              title="Produk tidak ditemukan"
              description="Belum ada produk aktif yang sesuai atau coba ubah filter pencarian Anda."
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
