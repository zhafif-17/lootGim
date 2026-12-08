"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getSellerOrders, type SellerOrderRow } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "warning" | "success" | "error" | "info" | "neutral" }
> = {
  PENDING_PAYMENT: { label: "Menunggu Bayar", variant: "neutral" },
  PAID: { label: "Dibayar", variant: "warning" },
  DELIVERED: { label: "Kode Terkirim", variant: "info" },
  COMPLETED: { label: "Selesai", variant: "success" },
  DISPUTED: { label: "Sengketa", variant: "error" },
  REFUNDED: { label: "Refund", variant: "error" },
  FAILED: { label: "Gagal", variant: "error" },
  EXPIRED: { label: "Kedaluwarsa", variant: "neutral" },
};

const FILTER_OPTIONS = [
  { value: "ALL", label: "Semua" },
  { value: "PAID", label: "Dibayar" },
  { value: "DELIVERED", label: "Kode Terkirim" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "DISPUTED", label: "Sengketa" },
  { value: "REFUNDED", label: "Refund" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PesananPenjualPage() {
  const [orders, setOrders] = useState<SellerOrderRow[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (status: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSellerOrders({ status, take: 30 });
      setOrders(res.items);
      setTotal(res.total);
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat daftar pesanan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders(statusFilter);
  }, [statusFilter, loadOrders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary">
            Pesanan Masuk ({total})
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Daftar transaksi toko beserta rincian potongan komisi platform, komisi affiliate, dan pendapatan bersih.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter status pesanan"
        >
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
          Memuat daftar pesanan toko...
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
            onClick={() => void loadOrders(statusFilter)}
            className="cursor-pointer w-fit"
          >
            Coba Lagi
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-6">
          <EmptyState
            variant="orders"
            title="Belum ada pesanan masuk"
            description="Pesanan dari pembeli untuk produk toko Anda akan muncul di halaman ini."
          />
        </div>
      ) : (
        <>
          {/* Mobile card list (< md) */}
          <ul
            className="space-y-3 md:hidden"
            role="list"
            aria-label="Daftar pesanan masuk"
          >
            {orders.map((order) => {
              const statusMeta = STATUS_MAP[order.status] ?? {
                label: order.status,
                variant: "neutral" as const,
              };

              return (
                <li
                  key={order.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-brand-700">
                        {order.invoiceNo}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {formatDate(order.createdAt)} | {order.buyerName}
                      </p>
                    </div>
                    <Badge variant={statusMeta.variant} className="shrink-0">
                      {statusMeta.label}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {order.items.map((item) => (
                      <div key={item.id} className="border-b border-surface-border/50 pb-1.5 last:border-b-0 last:pb-0">
                        <p className="font-semibold text-text-primary">
                          {item.productName} ({item.variantName} x{item.qty})
                        </p>
                        <p className="text-[11px] text-text-secondary tabular-nums">
                          Harga: {formatRupiah(item.lineTotal)} | Platform: -
                          {formatRupiah(item.platformFee)}
                          {item.affiliateFee > 0
                            ? ` | Affiliate: -${formatRupiah(item.affiliateFee)}`
                            : ""}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2 border-t border-surface-border pt-3 text-xs">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Omzet Item
                      </span>
                      <span className="font-medium text-text-primary tabular-nums">
                        {formatRupiah(order.subtotal)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Total Potongan
                      </span>
                      <span className="font-medium text-status-warning tabular-nums">
                        -{formatRupiah(order.platformFee + order.affiliateFee)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-text-secondary">
                        Bersih
                      </span>
                      <span className="font-bold text-brand-700 tabular-nums">
                        {formatRupiah(order.sellerEarning)}
                      </span>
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
                    <th className="py-3 px-4 whitespace-nowrap">Invoice &amp; Waktu</th>
                    <th className="py-3 px-4">Pembeli</th>
                    <th className="py-3 px-4">Produk &amp; Varian</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Subtotal</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Potongan Komisi</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Pendapatan Bersih</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {orders.map((order) => {
                    const statusMeta = STATUS_MAP[order.status] ?? {
                      label: order.status,
                      variant: "neutral" as const,
                    };

                    return (
                      <tr key={order.id} className="hover:bg-surface-bg/40 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-text-primary whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-mono text-xs font-bold text-brand-700">
                              {order.invoiceNo}
                            </span>
                            <span className="text-[11px] text-text-secondary">
                              {formatDate(order.createdAt)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-text-primary">
                          {order.buyerName}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <div className="space-y-1">
                            {order.items.map((item) => (
                              <div key={item.id}>
                                <span className="font-medium text-text-primary">
                                  {item.productName}
                                </span>{" "}
                                <span className="text-text-secondary">
                                  ({item.variantName} &times; {item.qty})
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs text-text-primary tabular-nums whitespace-nowrap">
                          {formatRupiah(order.subtotal)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs text-text-secondary tabular-nums whitespace-nowrap">
                          <div>Platform: -{formatRupiah(order.platformFee)}</div>
                          {order.affiliateFee > 0 && (
                            <div>Affiliate: -{formatRupiah(order.affiliateFee)}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-brand-700 tabular-nums whitespace-nowrap">
                          {formatRupiah(order.sellerEarning)}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <Badge variant={statusMeta.variant}>
                            {statusMeta.label}
                          </Badge>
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
