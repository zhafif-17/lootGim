"use client";

import { useCallback, useEffect, useState } from "react";
import { PowerOff } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Countdown } from "@/components/ui/Countdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import {
  disableAdminFlashSale,
  getAdminFlashSales,
  type AdminFlashSaleRow,
  type FlashSaleStatus,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const STATUS_BADGE: Record<
  FlashSaleStatus,
  { label: string; variant: "error" | "info" | "neutral" | "warning" }
> = {
  ACTIVE: { label: "Aktif", variant: "error" },
  UPCOMING: { label: "Terjadwal", variant: "info" },
  ENDED: { label: "Berakhir", variant: "neutral" },
  DISABLED: { label: "Dinonaktifkan", variant: "warning" },
};

const FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "UPCOMING", label: "Terjadwal" },
  { value: "ENDED", label: "Berakhir" },
  { value: "DISABLED", label: "Dinonaktifkan" },
];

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

export default function AdminFlashSalePage() {
  const { toast } = useToast();
  const [items, setItems] = useState<AdminFlashSaleRow[]>([]);
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disablingId, setDisablingId] = useState<number | null>(null);

  const loadFlashSales = useCallback(async (filter: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminFlashSales(filter);
      setItems(res.items);
      setServerTime(res.serverTime);
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat daftar flash sale.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFlashSales(statusFilter);
  }, [statusFilter, loadFlashSales]);

  const handleDisable = async (row: AdminFlashSaleRow) => {
    setDisablingId(row.id);
    try {
      await disableAdminFlashSale(row.id);
      toast(
        `Flash sale ${row.productName} (${row.variantName}) dinonaktifkan.`,
        "success",
      );
      await loadFlashSales(statusFilter);
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal menonaktifkan flash sale.",
        "error",
      );
    } finally {
      setDisablingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Kelola Flash Sale
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Pantau seluruh flash sale penjual dan nonaktifkan promo yang bermasalah sewaktu-waktu.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status flash sale">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              aria-pressed={statusFilter === opt.value}
              className={
                statusFilter === opt.value
                  ? "min-h-[44px] rounded-btn bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  : "min-h-[44px] rounded-btn border border-surface-border bg-surface-card px-3.5 py-2 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 text-sm text-text-secondary"
        >
          Memuat daftar flash sale...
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
            onClick={() => void loadFlashSales(statusFilter)}
            className="cursor-pointer w-fit"
          >
            Coba Lagi
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-6">
          <EmptyState
            variant="default"
            title="Tidak ada flash sale"
            description="Belum ada flash sale yang sesuai dengan filter status saat ini."
          />
        </div>
      ) : (
        <>
          {/* Mobile card view */}
          <ul className="space-y-3 md:hidden" role="list" aria-label="Daftar flash sale admin">
            {items.map((item) => {
              const badge = STATUS_BADGE[item.status];
              return (
                <li
                  key={item.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary">
                        {item.productName}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {item.variantName} | Toko: {item.sellerName}
                      </p>
                    </div>
                    <Badge variant={badge.variant} className="shrink-0">
                      {badge.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Harga Promo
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
                        Stok Tersedia
                      </span>
                      <span className="font-semibold text-text-primary tabular-nums">
                        {item.availableStock} item
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-text-secondary space-y-2 pt-1 border-t border-surface-border/60">
                    <p>{formatDateRange(item.startsAt, item.endsAt)}</p>
                    {item.status === "ACTIVE" && (
                      <Countdown
                        endsAt={item.endsAt}
                        serverTime={serverTime}
                        label="Sisa:"
                      />
                    )}
                    {item.isActive && item.status !== "ENDED" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={disablingId === item.id}
                        onClick={() => void handleDisable(item)}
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

          {/* Desktop table */}
          <div className="hidden md:block rounded-card border border-surface-border bg-surface-card shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="border-b border-surface-border bg-surface-bg text-xs uppercase text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Produk &amp; Varian</th>
                  <th className="px-4 py-3 font-medium">Toko</th>
                  <th className="px-4 py-3 font-medium">Harga Flash / Normal</th>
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
                          {item.variantName} (stok: {item.availableStock})
                        </p>
                      </td>
                      <td className="px-4 py-3 text-text-primary">
                        {item.sellerName}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-status-error tabular-nums">
                          {formatRupiah(item.salePrice)}
                        </span>
                        <span className="ml-2 text-xs text-text-secondary line-through tabular-nums">
                          {formatRupiah(item.normalPrice)}
                        </span>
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
                        {item.isActive && item.status !== "ENDED" ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            loading={disablingId === item.id}
                            onClick={() => void handleDisable(item)}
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
