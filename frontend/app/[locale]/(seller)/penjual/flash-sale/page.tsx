"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, PowerOff, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Countdown } from "@/components/ui/Countdown";
import { useToast } from "@/components/ui/Toast";
import {
  createSellerFlashSale,
  disableSellerFlashSale,
  getSellerFlashSales,
  getSellerProducts,
  type FlashSaleStatus,
  type SellerFlashSaleRow,
  type SellerProductItem,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

interface VariantOption {
  id: number;
  productId: number;
  productName: string;
  productStatus: string;
  variantName: string;
  price: number;
  stockCount: number;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDateRange(startsAt: string, endsAt: string): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  return `${fmt(startsAt)} s.d. ${fmt(endsAt)} WIB`;
}

const STATUS_BADGE: Record<
  FlashSaleStatus,
  { label: string; variant: "error" | "info" | "neutral" | "warning" }
> = {
  ACTIVE: { label: "Aktif", variant: "error" },
  UPCOMING: { label: "Terjadwal", variant: "info" },
  ENDED: { label: "Berakhir", variant: "neutral" },
  DISABLED: { label: "Dinonaktifkan", variant: "warning" },
};

export default function FlashSalePenjualPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<SellerFlashSaleRow[]>([]);
  const [products, setProducts] = useState<SellerProductItem[]>([]);
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [disablingId, setDisablingId] = useState<number | null>(null);

  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [salePrice, setSalePrice] = useState<string>("");
  const [startsAt, setStartsAt] = useState<string>(() =>
    toLocalDateTimeInput(new Date()),
  );
  const [endsAt, setEndsAt] = useState<string>(() =>
    toLocalDateTimeInput(new Date(Date.now() + 3 * 60 * 60 * 1000)),
  );
  const [formError, setFormError] = useState<string>("");

  const variantOptions = useMemo<VariantOption[]>(() => {
    const list: VariantOption[] = [];
    for (const product of products) {
      if (product.status === "REJECTED") continue;
      for (const variant of product.variants) {
        if (!variant.isActive) continue;
        list.push({
          id: variant.id,
          productId: product.id,
          productName: product.name,
          productStatus: product.status,
          variantName: variant.name,
          price: variant.price,
          stockCount: variant._count?.stock ?? 0,
        });
      }
    }
    return list;
  }, [products]);

  const selectedVariant = useMemo(
    () =>
      variantOptions.find((v) => String(v.id) === selectedVariantId) ?? null,
    [variantOptions, selectedVariantId],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [flashRes, prodRes] = await Promise.all([
        getSellerFlashSales(),
        getSellerProducts({ take: 100 }),
      ]);
      setItems(flashRes.items);
      setServerTime(flashRes.serverTime);
      setProducts(prodRes.items);
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat data flash sale.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedVariantId && variantOptions.length > 0) {
      setSelectedVariantId(String(variantOptions[0].id));
    }
  }, [selectedVariantId, variantOptions]);

  const handleOpenForm = () => {
    setFormError("");
    const now = new Date();
    setStartsAt(toLocalDateTimeInput(now));
    setEndsAt(toLocalDateTimeInput(new Date(now.getTime() + 3 * 60 * 60 * 1000)));
    setShowForm((v) => !v);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const variantIdNum = Number(selectedVariantId);
    const parsedPrice = Number(salePrice);

    if (!variantIdNum || !selectedVariant) {
      setFormError("Pilih produk dan varian terlebih dahulu.");
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 1) {
      setFormError("Harga flash sale harus berupa bilangan bulat minimal Rp 1.");
      return;
    }
    if (parsedPrice >= selectedVariant.price) {
      setFormError(
        `Harga flash sale harus lebih kecil dari harga normal (${formatRupiah(selectedVariant.price)}).`,
      );
      return;
    }

    const startDate = new Date(startsAt);
    const endDate = new Date(endsAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setFormError("Isi waktu mulai dan waktu selesai dengan benar.");
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      setFormError("Waktu selesai harus setelah waktu mulai.");
      return;
    }

    setSubmitting(true);
    try {
      await createSellerFlashSale({
        variantId: variantIdNum,
        salePrice: parsedPrice,
        startsAt: startDate.toISOString(),
        endsAt: endDate.toISOString(),
      });
      toast("Flash sale berhasil dibuat dan dijadwalkan.", "success");
      setSalePrice("");
      setShowForm(false);
      await loadData();
    } catch (err: any) {
      const msg = err?.body?.message;
      setFormError(
        Array.isArray(msg) ? msg.join(", ") : msg ?? "Gagal menyimpan flash sale.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisable = async (id: number) => {
    setDisablingId(id);
    try {
      await disableSellerFlashSale(id);
      toast("Flash sale dinonaktifkan.", "info");
      await loadData();
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menonaktifkan flash sale.", "error");
    } finally {
      setDisablingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Promo Flash Sale
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Atur harga flash sale per varian dan periode tayang. Stok tetap mengikuti stok varian tanpa pengurangan khusus.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleOpenForm}
          className="w-fit cursor-pointer"
          disabled={variantOptions.length === 0}
        >
          <Plus size={16} aria-hidden="true" />
          Buat Flash Sale
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <h2 className="text-sm font-bold text-text-primary">
            Atur Flash Sale Varian
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="flash-variant"
                className="text-sm font-medium text-text-primary mb-1 block"
              >
                Pilih Produk &amp; Varian
              </label>
              <select
                id="flash-variant"
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3.5 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
                required
              >
                {variantOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.productName} ({opt.variantName}) - Normal{" "}
                    {formatRupiah(opt.price)} | Stok {opt.stockCount}
                  </option>
                ))}
              </select>
              {selectedVariant && (
                <p className="mt-1 text-xs text-text-secondary">
                  Harga normal varian:{" "}
                  <strong className="text-text-primary">
                    {formatRupiah(selectedVariant.price)}
                  </strong>{" "}
                  (stok saat ini: {selectedVariant.stockCount} item, tidak diubah oleh flash sale).
                </p>
              )}
            </div>

            <Input
              label="Harga Flash Sale (Rp)"
              type="number"
              min={1}
              max={selectedVariant ? Math.max(1, selectedVariant.price - 1) : undefined}
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder={
                selectedVariant
                  ? `Maks. ${formatRupiah(Math.max(1, selectedVariant.price - 1))}`
                  : "Contoh: 35000"
              }
              required
            />

            <div className="hidden sm:block" />

            <Input
              label="Waktu Mulai"
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              required
            />

            <Input
              label="Waktu Selesai"
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              required
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-status-error">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowForm(false)}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              className="cursor-pointer"
            >
              Simpan Flash Sale
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 text-sm text-text-secondary"
        >
          Memuat daftar flash sale toko...
        </div>
      ) : error ? (
        <div className="rounded-card border border-status-error/30 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p role="alert" className="text-sm text-status-error">
            {error}
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadData()}
            className="cursor-pointer w-fit"
          >
            Coba Lagi
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-6">
          <EmptyState
            variant="default"
            title="Belum ada flash sale"
            description="Buat flash sale untuk salah satu varian produk aktif Anda agar tampil di beranda selama periode promo."
          />
        </div>
      ) : (
        <>
          {/* Mobile card list (< md) */}
          <ul
            className="space-y-3 md:hidden"
            role="list"
            aria-label="Daftar promo flash sale"
          >
            {items.map((item) => {
              const badge = STATUS_BADGE[item.status];
              return (
                <li
                  key={item.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary leading-snug">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {item.variantName}
                      </p>
                    </div>
                    <Badge variant={badge.variant} className="shrink-0">
                      {badge.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Harga Flash
                      </span>
                      <span className="text-sm font-bold text-status-error">
                        {formatRupiah(item.salePrice)}
                      </span>
                      <span className="ml-1.5 text-[11px] text-text-secondary line-through">
                        {formatRupiah(item.normalPrice)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-text-secondary">
                        Stok Varian
                      </span>
                      <span className="font-semibold text-text-primary tabular-nums">
                        {item.availableStock} item
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-surface-border/60 space-y-2 text-xs text-text-secondary">
                    <p>Periode: {formatDateRange(item.startsAt, item.endsAt)}</p>
                    {item.status === "ACTIVE" && (
                      <div className="flex items-center gap-1.5">
                        <span>Sisa waktu:</span>
                        <Countdown endsAt={item.endsAt} serverTime={serverTime} />
                      </div>
                    )}
                    {(item.status === "ACTIVE" || item.status === "UPCOMING") && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={disablingId === item.id}
                        onClick={() => void handleDisable(item.id)}
                        className="w-full cursor-pointer"
                      >
                        <PowerOff size={14} aria-hidden="true" />
                        Nonaktifkan Flash Sale
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop table (>= md) */}
          <div className="hidden md:block rounded-card border border-surface-border bg-surface-card shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="border-b border-surface-border bg-surface-bg text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Produk &amp; Varian</th>
                  <th className="px-4 py-3 font-medium">Harga Normal</th>
                  <th className="px-4 py-3 font-medium">Harga Flash</th>
                  <th className="px-4 py-3 font-medium">Stok Varian</th>
                  <th className="px-4 py-3 font-medium">Periode</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {items.map((item) => {
                  const badge = STATUS_BADGE[item.status];
                  return (
                    <tr key={item.id} className="hover:bg-surface-bg/50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text-primary">
                          {item.productName}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {item.variantName}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-text-secondary line-through tabular-nums">
                        {formatRupiah(item.normalPrice)}
                      </td>
                      <td className="px-4 py-3 font-bold text-status-error tabular-nums">
                        {formatRupiah(item.salePrice)} (-{item.discountPercent}%)
                      </td>
                      <td className="px-4 py-3 text-text-primary tabular-nums">
                        {item.availableStock} item
                      </td>
                      <td className="px-4 py-3 text-xs text-text-secondary">
                        <div>{formatDateRange(item.startsAt, item.endsAt)}</div>
                        {item.status === "ACTIVE" && (
                          <div className="mt-1">
                            <Countdown
                              endsAt={item.endsAt}
                              serverTime={serverTime}
                              label="Sisa:"
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.status === "ACTIVE" || item.status === "UPCOMING" ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            loading={disablingId === item.id}
                            onClick={() => void handleDisable(item.id)}
                            className="cursor-pointer"
                          >
                            <PowerOff size={14} aria-hidden="true" />
                            Nonaktifkan
                          </Button>
                        ) : (
                          <span className="text-xs text-text-secondary">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
