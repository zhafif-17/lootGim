import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { DUMMY_TOPUP_PRODUCTS } from "@/lib/dummy-data";
import { formatRupiah } from "@/lib/utils";
import { TOPUP_CATEGORIES } from "../page";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";

interface PageProps {
  params: Promise<{ kategori: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { kategori } = await params;
  const cat = TOPUP_CATEGORIES.find((c) => c.slug === kategori);
  if (!cat) return { title: "Kategori Tidak Ditemukan | LootGim" };

  return {
    title: `Beli ${cat.name} Online Termurah | LootGim`,
    description: `Layanan isi ${cat.name} online terpercaya. Proses instan dengan harga distributor.`,
  };
}

export default async function TopupKategoriPage({ params }: PageProps) {
  const { kategori } = await params;
  const currentCat = TOPUP_CATEGORIES.find((c) => c.slug === kategori);

  if (!currentCat) notFound();

  // Map slug to category name in DUMMY_TOPUP_PRODUCTS
  const categoryNameMap: Record<string, string> = {
    pulsa: "Pulsa",
    "paket-data": "Paket Data",
    "token-pln": "Token PLN",
    "top-up-game": "Top Up Game",
  };

  const dbCategoryName = categoryNameMap[kategori] || "";
  const products = DUMMY_TOPUP_PRODUCTS.filter(
    (p) => p.category === dbCategoryName && p.isActive
  );

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/topup"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 mb-6 cursor-pointer"
      >
        <ArrowLeft size={16} />
        Semua Kategori Top-Up
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">
          {currentCat.name}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Pilih nominal yang kamu inginkan, lalu masukkan ID atau nomor tujuan.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => (
          <Link
            key={p.id}
            href={`/topup/${kategori}/${p.buyerSkuCode.toLowerCase()}`}
            className="group flex flex-col justify-between rounded-card border border-surface-border bg-surface-card p-5 shadow-card hover:border-brand-300 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="rounded px-2 py-0.5 text-xs font-semibold bg-surface-bg text-text-secondary">
                  {p.brand}
                </span>
                <span className="font-mono text-xs text-text-secondary">
                  {p.buyerSkuCode}
                </span>
              </div>
              <h2 className="text-base font-bold text-text-primary group-hover:text-brand-700 transition-colors">
                {p.productName}
              </h2>
            </div>

            <div className="mt-6 pt-3 border-t border-surface-border flex items-center justify-between">
              <div>
                <span className="text-[10px] text-text-secondary block">Harga</span>
                <span className="text-base font-bold text-brand-700">
                  {formatRupiah(p.price)}
                </span>
              </div>
              <span className="flex items-center gap-1 text-xs font-semibold text-brand-700">
                Pilih
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

