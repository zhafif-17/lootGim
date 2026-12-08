"use client";

import { useEffect, useMemo, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useCart, type CartItem } from "@/hooks/useCart";
import { getPublicProductBySlug, resolveMediaUrl } from "@/lib/api";
import { formatRupiah, cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { Cpu, Gamepad2, Minus, Monitor, Package, Plus, Trash2 } from "lucide-react";

interface EnrichedCartMeta {
  imageUrl: string | null;
  warrantyDays: number;
  categorySlug: string;
}

const categoryIcons: Record<string, React.ElementType> = {
  "ai-tools": Cpu,
  game: Gamepad2,
  software: Monitor,
  lainnya: Package,
};

function CartThumbnail({
  item,
  meta,
}: {
  item: CartItem;
  meta?: EnrichedCartMeta;
}) {
  const imageUrl = resolveMediaUrl(item.imageUrl ?? meta?.imageUrl);
  const categorySlug = item.categorySlug ?? meta?.categorySlug ?? "lainnya";
  const Icon = categoryIcons[categorySlug] ?? Package;

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={item.productName}
        width={64}
        height={64}
        className="h-16 w-16 shrink-0 rounded-lg border border-surface-border object-cover bg-surface-bg"
      />
    );
  }

  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-surface-border bg-brand-50 text-brand-700"
      aria-hidden="true"
    >
      <Icon size={24} strokeWidth={1.6} />
    </div>
  );
}

function CartItemRow({
  item,
  meta,
  onRemove,
  onQtyChange,
}: {
  item: CartItem;
  meta?: EnrichedCartMeta;
  onRemove: () => void;
  onQtyChange: (qty: number) => void;
}) {
  const maxQty = Math.min(item.maxStock ?? 99, 99);
  const warrantyDays = item.warrantyDays ?? meta?.warrantyDays ?? 0;

  return (
    <li className="py-4 first:pt-2 last:pb-0 border-b border-surface-border/70 last:border-b-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        {/* Left: thumbnail + product details */}
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <Link
            href={`/produk/${item.slug}`}
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-brand-700 rounded-lg"
          >
            <CartThumbnail item={item} meta={meta} />
          </Link>

          <div className="min-w-0 flex-1">
            <Link
              href={`/produk/${item.slug}`}
              className="block text-sm font-semibold text-text-primary hover:text-brand-700 leading-snug line-clamp-2 focus-visible:outline-2 focus-visible:outline-brand-700 rounded"
            >
              {item.productName}
            </Link>

            <p className="mt-1 text-xs text-text-secondary">
              {item.variantName}
              {" · Instan"}
              {warrantyDays > 0 ? ` · garansi ${warrantyDays} hari` : ""}
            </p>

            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-base font-bold text-text-primary tabular-nums">
                {formatRupiah(item.price)}
              </span>
              {item.qty > 1 && (
                <span className="text-xs text-text-secondary tabular-nums">
                  (Subtotal {formatRupiah(item.price * item.qty)})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom-right: trash button + qty stepper */}
        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Hapus ${item.productName} dari keranjang`}
            className="flex h-11 w-11 items-center justify-center rounded-btn text-text-secondary hover:bg-red-50 hover:text-status-error transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-status-error"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>

          <div
            className="inline-flex h-11 items-center rounded-btn border border-surface-border bg-surface-card overflow-hidden"
            role="group"
            aria-label={`Jumlah ${item.productName}`}
          >
            <button
              type="button"
              onClick={() => item.qty > 1 && onQtyChange(item.qty - 1)}
              disabled={item.qty <= 1}
              aria-label="Kurangi jumlah"
              className={cn(
                "flex h-full w-10 items-center justify-center text-text-secondary transition-colors",
                "hover:bg-surface-bg focus-visible:outline-2 focus-visible:outline-brand-700",
                item.qty <= 1 ? "cursor-not-allowed opacity-40" : "cursor-pointer"
              )}
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span
              className="min-w-[2.25rem] text-center text-sm font-semibold text-text-primary tabular-nums"
              aria-live="polite"
            >
              {item.qty}
            </span>
            <button
              type="button"
              onClick={() => item.qty < maxQty && onQtyChange(item.qty + 1)}
              disabled={item.qty >= maxQty}
              aria-label="Tambah jumlah"
              className={cn(
                "flex h-full w-10 items-center justify-center text-text-secondary transition-colors",
                "hover:bg-surface-bg focus-visible:outline-2 focus-visible:outline-brand-700",
                item.qty >= maxQty ? "cursor-not-allowed opacity-40" : "cursor-pointer"
              )}
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function KeranjangPage() {
  const { items, count, subtotal, removeItem, updateQty } = useCart();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [metaBySlug, setMetaBySlug] = useState<Record<string, EnrichedCartMeta>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || items.length === 0) return;

    const slugsNeedingMeta = [
      ...new Set(
        items
          .filter(
            (i) =>
              (i.imageUrl === undefined || i.warrantyDays === undefined) &&
              !metaBySlug[i.slug]
          )
          .map((i) => i.slug)
      ),
    ];

    if (slugsNeedingMeta.length === 0) return;

    let cancelled = false;
    Promise.all(
      slugsNeedingMeta.map(async (slug) => {
        try {
          const detail = await getPublicProductBySlug(slug);
          if (!detail) return null;
          return {
            slug,
            meta: {
              imageUrl: detail.imageUrl ?? null,
              warrantyDays: detail.warrantyDays ?? 0,
              categorySlug: detail.categorySlug ?? "lainnya",
            },
          };
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, EnrichedCartMeta> = {};
      for (const entry of results) {
        if (entry) updates[entry.slug] = entry.meta;
      }
      if (Object.keys(updates).length > 0) {
        setMetaBySlug((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [mounted, items, metaBySlug]);

  const sellerGroups = useMemo(() => {
    const map = new Map<
      number,
      { sellerId: number; sellerName: string; items: CartItem[] }
    >();
    for (const item of items) {
      const existing = map.get(item.sellerId);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.sellerId, {
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          items: [item],
        });
      }
    }
    return [...map.values()];
  }, [items]);

  if (!mounted) return null;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          variant="cart"
          title="Keranjang belanja kosong"
          description="Temukan produk digital yang kamu butuhkan di katalog kami."
          action={{ label: "Lihat katalog", onClick: () => router.push("/katalog") }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Heading */}
      <h1 className="text-2xl font-bold text-text-primary mb-4">
        Keranjang ({count})
      </h1>

      {/* Info strip */}
      <div className="mb-6 rounded-card border border-brand-200/70 bg-brand-50 px-4 py-3 text-sm text-text-secondary">
        Keranjang ini tersimpan di perangkat ini. Kode voucher dan detail penerima diisi pada halaman pembayaran.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        {/* Seller-grouped cart cards */}
        <div className="space-y-4">
          {sellerGroups.map((group) => (
            <section
              key={group.sellerId}
              aria-label={`Produk dari toko ${group.sellerName}`}
              className="rounded-card border border-surface-border bg-surface-card p-4 sm:p-5 shadow-card"
            >
              <h2 className="text-sm font-semibold text-text-primary mb-3">
                {group.sellerName}
              </h2>

              <ul role="list" aria-label={`Daftar produk ${group.sellerName}`}>
                {group.items.map((item) => (
                  <CartItemRow
                    key={item.variantId}
                    item={item}
                    meta={metaBySlug[item.slug]}
                    onRemove={() => removeItem(item.variantId)}
                    onQtyChange={(qty) => updateQty(item.variantId, qty)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Summary */}
        <aside
          aria-label="Ringkasan pesanan"
          className="lg:sticky lg:top-20 h-fit rounded-card border border-surface-border bg-surface-card shadow-card p-5 flex flex-col gap-4"
        >
          <h2 className="text-base font-semibold text-text-primary">
            Ringkasan Pesanan
          </h2>

          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-secondary">Subtotal ({count} item)</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {formatRupiah(subtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Diskon voucher</dt>
              <dd className="text-text-secondary">Masukkan kode di checkout</dd>
            </div>
            <div className="border-t border-surface-border pt-2 flex justify-between font-bold text-text-primary">
              <dt>Total</dt>
              <dd className="text-brand-700 text-base tabular-nums">
                {formatRupiah(subtotal)}
              </dd>
            </div>
          </dl>

          <Link
            href="/checkout"
            className={cn(
              "flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn",
              "bg-brand-700 px-4 py-3 text-sm font-semibold text-white",
              "hover:bg-brand-800 active:bg-brand-900 transition-colors cursor-pointer",
              "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2"
            )}
          >
            Lanjut ke pembayaran
          </Link>

          <Link
            href="/katalog"
            className="text-center text-sm text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 rounded cursor-pointer py-1"
          >
            Lanjut belanja
          </Link>
        </aside>
      </div>
    </div>
  );
}
