"use client";

import { useEffect, useState, useCallback } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  getSellerProducts,
  getSellerProfile,
  publishSellerProduct,
  updateSellerProduct,
  type SellerProductItem,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import {
  PlusCircle,
  Layers,
  Edit,
  Search,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  Eye,
  EyeOff,
} from "lucide-react";

const STATUS_BADGE_MAP: Record<
  SellerProductItem["status"],
  { label: string; variant: "success" | "warning" | "neutral" | "error" }
> = {
  ACTIVE: { label: "Tayang", variant: "success" },
  DRAFT: { label: "Draf", variant: "warning" },
  HIDDEN: { label: "Disembunyikan", variant: "neutral" },
  REJECTED: { label: "Ditolak", variant: "error" },
};

export function SellerProductsClient() {
  const router = useRouter();
  const { toast } = useToast();

  const [products, setProducts] = useState<SellerProductItem[]>([]);
  const [sellerStatus, setSellerStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setNeedsLogin(false);

    try {
      const [profile, res] = await Promise.all([
        getSellerProfile(),
        getSellerProducts({
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          take: 50,
        }),
      ]);
      setSellerStatus(profile.status);
      setProducts(res.items);
    } catch (err: any) {
      if (err?.status === 401 || err?.status === 403) {
        setNeedsLogin(true);
        setErrorMsg(
          err?.body?.message ??
            "Silakan masuk menggunakan akun penjual untuk mengelola produk."
        );
      } else {
        setErrorMsg(
          err?.body?.message ?? "Gagal memuat daftar produk toko Anda."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleStatus = async (product: SellerProductItem) => {
    const isPublishing = product.status !== "ACTIVE";
    setTogglingId(product.id);
    try {
      const updated = isPublishing
        ? await publishSellerProduct(product.id)
        : await updateSellerProduct(product.id, { status: "HIDDEN" });
      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, status: updated.status } : item
        )
      );
      toast(
        isPublishing
          ? `Produk "${product.name}" sekarang tayang di katalog.`
          : `Produk "${product.name}" disembunyikan dari katalog.`,
        "success"
      );
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal mengubah status tayang produk.",
        "error"
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Daftar Produk Toko
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Kelola katalog, varian harga, stok kode digital, dan status tayang produk Anda.
          </p>
        </div>

        <Link
          href="/penjual/produk/baru"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 w-fit cursor-pointer"
        >
          <PlusCircle size={16} aria-hidden="true" />
          Tambah Produk Baru
        </Link>
      </div>

      {/* Store verification banner if not VERIFIED */}
      {sellerStatus && sellerStatus !== "VERIFIED" && (
        <div className="rounded-card border border-status-warning/40 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert
              size={20}
              className="text-status-warning shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-sm">
              <p className="font-semibold text-text-primary">
                Toko berstatus {sellerStatus}. Verifikasi dibutuhkan untuk menambah produk.
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                {sellerStatus === "PENDING"
                  ? "Ajukan verifikasi KTP atau rekening dan tunggu persetujuan admin agar toko dapat menambah dan menayangkan produk."
                  : sellerStatus === "REJECTED"
                  ? "Pengajuan verifikasi toko ditolak. Perbaiki data verifikasi Anda agar bisa berjualan."
                  : "Toko Anda sedang diblokir. Hubungi admin untuk informasi lebih lanjut."}
              </p>
            </div>
          </div>

          {sellerStatus !== "BLOCKED" && (
            <Link
              href="/penjual/verifikasi"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-btn border border-brand-700 bg-surface-card px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer"
            >
              Buka Halaman Verifikasi
            </Link>
          )}
        </div>
      )}

      {/* Search and filter controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="seller-product-search" className="sr-only">
            Cari nama atau catalog key produk
          </label>
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="seller-product-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk atau catalog key..."
            className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card pl-10 pr-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-700"
          />
        </div>

        <div className="sm:w-48">
          <label htmlFor="seller-product-status-filter" className="sr-only">
            Filter status produk
          </label>
          <select
            id="seller-product-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3.5 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Tayang (ACTIVE)</option>
            <option value="DRAFT">Draf (DRAFT)</option>
            <option value="HIDDEN">Disembunyikan (HIDDEN)</option>
            <option value="REJECTED">Ditolak (REJECTED)</option>
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-4"
          aria-busy="true"
          aria-label="Memuat daftar produk toko"
        >
          <p className="text-sm text-text-secondary">Memuat daftar produk toko...</p>
          <div className="space-y-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-14 rounded-btn bg-surface-bg animate-pulse"
              />
            ))}
          </div>
        </div>
      )}

      {/* Error state */}
      {!loading && errorMsg && (
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/60 p-6 text-center space-y-3"
        >
          <AlertCircle
            size={28}
            className="text-status-error mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">{errorMsg}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {needsLogin ? (
              <Link
                href="/masuk"
                className="inline-flex min-h-[44px] items-center rounded-btn bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors cursor-pointer"
              >
                Masuk ke Akun Penjual
              </Link>
            ) : (
              <Button type="button" variant="secondary" onClick={loadData}>
                <RefreshCw size={15} aria-hidden="true" />
                Coba Lagi
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !errorMsg && products.length === 0 && (
        <div className="rounded-card border border-surface-border bg-surface-card shadow-card">
          <EmptyState
            variant="default"
            title={
              search || statusFilter
                ? "Tidak ada produk yang cocok dengan filter"
                : "Belum ada produk di toko Anda"
            }
            description={
              search || statusFilter
                ? "Ubah kata kunci pencarian atau pilih semua status untuk melihat produk Anda."
                : "Buat produk digital pertama Anda, tambahkan varian harga, lalu unggah stok kode."
            }
            action={
              search || statusFilter
                ? {
                    label: "Reset Filter",
                    onClick: () => {
                      setSearch("");
                      setStatusFilter("");
                    },
                  }
                : {
                    label: "Tambah Produk Baru",
                    onClick: () =>
                      router.push(
                        "/penjual/produk/baru" as Parameters<
                          typeof router.push
                        >[0]
                      ),
                  }
            }
          />
        </div>
      )}

      {/* Product list (mobile cards & desktop table) */}
      {!loading && !errorMsg && products.length > 0 && (
        <>
          {/* Mobile card list (< md) */}
          <ul
            className="space-y-3 md:hidden"
            role="list"
            aria-label="Daftar produk toko"
          >
            {products.map((p) => {
              const totalStock = p.variants.reduce(
                (acc, v) => acc + (v._count?.stock ?? 0),
                0
              );
              const lowestPrice =
                p.variants.length > 0
                  ? Math.min(...p.variants.map((v) => v.price))
                  : 0;
              const statusMeta = STATUS_BADGE_MAP[p.status];

              return (
                <li
                  key={p.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary leading-snug">
                        {p.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-text-secondary truncate">
                        {p.catalogKey}
                      </p>
                    </div>
                    <Badge variant={statusMeta.variant} className="shrink-0">
                      {statusMeta.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Kategori
                      </span>
                      <span className="font-medium text-text-primary">
                        {p.category.name}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Varian
                      </span>
                      <span className="font-medium text-text-primary">
                        {p.variants.length} varian
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-text-secondary">
                        Total Stok
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          totalStock < 5
                            ? "text-status-warning"
                            : "text-text-primary"
                        }`}
                      >
                        {totalStock} item
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Harga
                      </span>
                      <span className="text-sm font-bold text-brand-700">
                        {p.variants.length > 0
                          ? `Mulai ${formatRupiah(lowestPrice)}`
                          : "Belum ada varian"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {p.status !== "REJECTED" && (
                        <button
                          type="button"
                          disabled={togglingId === p.id}
                          onClick={() => handleToggleStatus(p)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn border border-surface-border bg-surface-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-bg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {p.status === "ACTIVE" ? (
                            <>
                              <EyeOff size={14} aria-hidden="true" />
                              Sembunyikan
                            </>
                          ) : (
                            <>
                              <Eye size={14} aria-hidden="true" />
                              Tayangkan
                            </>
                          )}
                        </button>
                      )}
                      <Link
                        href={`/penjual/produk/${p.id}/stok`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn border border-brand-700/30 bg-brand-50 px-3 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer"
                      >
                        <Layers size={14} aria-hidden="true" />
                        Stok
                      </Link>
                      <Link
                        href={`/penjual/produk/${p.id}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn border border-surface-border bg-surface-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-bg transition-colors cursor-pointer"
                      >
                        <Edit size={14} aria-hidden="true" />
                        Edit
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop table (>= md) */}
          <div className="hidden md:block rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" role="table">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-bg/50 text-xs text-text-secondary">
                    <th className="py-3 px-4">Nama Produk</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Varian &amp; Harga</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">
                      Total Stok
                    </th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {products.map((p) => {
                    const totalStock = p.variants.reduce(
                      (acc, v) => acc + (v._count?.stock ?? 0),
                      0
                    );
                    const lowestPrice =
                      p.variants.length > 0
                        ? Math.min(...p.variants.map((v) => v.price))
                        : 0;
                    const statusMeta = STATUS_BADGE_MAP[p.status];

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-surface-bg/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-medium text-text-primary">
                          <div className="flex flex-col">
                            <span>{p.name}</span>
                            <span className="font-mono text-[11px] text-text-secondary">
                              {p.catalogKey}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-text-secondary text-xs whitespace-nowrap">
                          {p.category.name}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-bold text-brand-700 text-xs">
                              {p.variants.length > 0
                                ? `Mulai ${formatRupiah(lowestPrice)}`
                                : "Belum ada varian"}
                            </span>
                            <span className="text-[11px] text-text-secondary">
                              {p.variants.length} varian
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-xs tabular-nums whitespace-nowrap">
                          <span
                            className={
                              totalStock < 5
                                ? "text-status-warning font-bold"
                                : "text-text-primary"
                            }
                          >
                            {totalStock} item
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <Badge variant={statusMeta.variant}>
                            {statusMeta.label}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-3 whitespace-nowrap">
                          {p.status !== "REJECTED" && (
                            <button
                              type="button"
                              disabled={togglingId === p.id}
                              onClick={() => handleToggleStatus(p)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-brand-700 hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {p.status === "ACTIVE" ? (
                                <>
                                  <EyeOff size={13} aria-hidden="true" />
                                  Sembunyikan
                                </>
                              ) : (
                                <>
                                  <Eye size={13} aria-hidden="true" />
                                  Tayangkan
                                </>
                              )}
                            </button>
                          )}
                          <Link
                            href={`/penjual/produk/${p.id}/stok`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                          >
                            <Layers size={13} aria-hidden="true" />
                            Stok
                          </Link>
                          <Link
                            href={`/penjual/produk/${p.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-text-primary hover:underline cursor-pointer"
                          >
                            <Edit size={13} aria-hidden="true" />
                            Edit
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
