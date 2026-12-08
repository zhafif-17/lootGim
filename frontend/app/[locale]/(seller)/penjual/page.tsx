"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  getSellerDashboard,
  type SellerDashboardResponse,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import {
  ShoppingBag,
  TrendingUp,
  Clock,
  Wallet,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  PlusCircle,
} from "lucide-react";

const ORDER_STATUS_BADGE: Record<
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

export default function PenjualDashboardPage() {
  const [data, setData] = useState<SellerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSellerDashboard();
      setData(res);
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat ringkasan toko.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="rounded-card border border-surface-border bg-surface-card p-6 text-sm text-text-secondary"
      >
        Memuat ringkasan dashboard toko...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-card border border-status-error/30 bg-red-50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p role="alert" className="text-sm text-status-error">
          {error ?? "Data toko tidak tersedia."}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void loadDashboard()}
          className="cursor-pointer w-fit"
        >
          Muat Ulang
        </Button>
      </div>
    );
  }

  const { seller, metrics, recentOrders, lowStockAlerts, storeHealth } = data;
  const orderGrowthLabel =
    metrics.ordersYesterday > 0
      ? `${metrics.ordersToday >= metrics.ordersYesterday ? "+" : ""}${Math.round(
          ((metrics.ordersToday - metrics.ordersYesterday) /
            metrics.ordersYesterday) *
            100,
        )}% dari kemarin`
      : `${metrics.ordersThisMonth} pesanan bulan ini`;

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-text-primary">
              Halo, {seller.storeName}
            </h1>
            {seller.verifiedBadge ? (
              <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-status-info">
                <ShieldCheck size={13} aria-hidden="true" />
                Terverifikasi
              </span>
            ) : (
              <Badge variant="warning">{seller.status}</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            {seller.status === "VERIFIED"
              ? "Toko aktif dan sistem pengiriman otomatis berjalan normal."
              : "Lengkapi verifikasi toko agar produk dapat ditayangkan ke katalog publik."}
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/penjual/produk/baru"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            <PlusCircle size={16} aria-hidden="true" />
            Tambah Produk
          </Link>
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Pesanan Hari Ini */}
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Pesanan Hari Ini</span>
            <span className="p-2 rounded-btn bg-blue-50 text-blue-600">
              <ShoppingBag size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-bold text-text-primary tabular-nums">
            {metrics.ordersToday}
          </div>
          <span className="text-xs text-text-secondary font-medium flex items-center gap-1 mt-1">
            {orderGrowthLabel}
          </span>
        </div>

        {/* Metric 2: Omzet Bulan Ini */}
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Omzet Bulan Ini</span>
            <span className="p-2 rounded-btn bg-emerald-50 text-emerald-600">
              <TrendingUp size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-bold text-text-primary tabular-nums">
            {formatRupiah(metrics.omzetThisMonth)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block tabular-nums">
            {metrics.successfulTransactionsCount} transaksi terkirim/selesai
          </span>
        </div>

        {/* Metric 3: Saldo Tertahan (Escrow) */}
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Saldo Tertahan (Escrow)</span>
            <span className="p-2 rounded-btn bg-amber-50 text-amber-600">
              <Clock size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-bold text-status-warning tabular-nums">
            {formatRupiah(metrics.heldBalance)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Rilis otomatis sesuai masa garansi
          </span>
        </div>

        {/* Metric 4: Saldo Dapat Ditarik */}
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Saldo Dapat Ditarik</span>
            <span className="p-2 rounded-btn bg-brand-50 text-brand-700">
              <Wallet size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-bold text-brand-700 tabular-nums">
            {formatRupiah(metrics.availableBalance)}
          </div>
          <Link
            href="/penjual/penarikan"
            className="text-xs font-semibold text-brand-700 hover:underline mt-1 inline-flex items-center gap-1 cursor-pointer"
          >
            Tarik Saldo <ArrowRight size={11} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Content sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent orders */}
        <section
          aria-labelledby="recent-orders-heading"
          className="lg:col-span-2 rounded-card border border-surface-border bg-surface-card p-4 sm:p-6 shadow-card"
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-border">
            <h2
              id="recent-orders-heading"
              className="text-base font-bold text-text-primary"
            >
              Pesanan Terakhir
            </h2>
            <Link
              href="/penjual/pesanan"
              className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
            >
              Lihat Semua
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <EmptyState
              variant="orders"
              title="Belum ada pesanan"
              description="Pesanan baru dari pembeli akan muncul otomatis di sini setelah dibayar."
            />
          ) : (
            <>
              {/* Mobile list (< md) */}
              <ul className="divide-y divide-surface-border md:hidden" role="list">
                {recentOrders.map((order) => {
                  const firstItem = order.items[0];
                  const badge = ORDER_STATUS_BADGE[order.status] ?? {
                    label: order.status,
                    variant: "neutral" as const,
                  };
                  return (
                    <li
                      key={order.id}
                      className="py-3 first:pt-0 last:pb-0 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-brand-700">
                          {order.invoiceNo}
                        </span>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>
                      <p className="text-sm font-medium text-text-primary leading-snug">
                        {firstItem?.productName ?? "Produk Digital"}
                        {order.items.length > 1 ? ` (+${order.items.length - 1} item)` : ""}
                      </p>
                      <div className="flex items-center justify-between text-xs text-text-secondary">
                        <span>Pembeli: {order.buyerName}</span>
                        <span className="font-semibold text-brand-700 tabular-nums">
                          {formatRupiah(order.sellerEarning)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Desktop table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm" role="table">
                  <thead>
                    <tr className="border-b border-surface-border text-xs text-text-secondary">
                      <th className="py-2.5 px-2 whitespace-nowrap">Invoice</th>
                      <th className="py-2.5 px-2">Pembeli</th>
                      <th className="py-2.5 px-2">Produk</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2 text-right whitespace-nowrap">
                        Penghasilan Bersih
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {recentOrders.map((order) => {
                      const firstItem = order.items[0];
                      const badge = ORDER_STATUS_BADGE[order.status] ?? {
                        label: order.status,
                        variant: "neutral" as const,
                      };
                      return (
                        <tr key={order.id} className="hover:bg-surface-bg/50">
                          <td className="py-3 px-2 font-mono text-xs font-semibold text-text-primary whitespace-nowrap">
                            {order.invoiceNo}
                          </td>
                          <td className="py-3 px-2 text-xs text-text-secondary whitespace-nowrap">
                            {order.buyerName}
                          </td>
                          <td className="py-3 px-2 text-xs text-text-primary max-w-[180px] truncate">
                            {firstItem?.productName ?? "Produk Digital"}
                          </td>
                          <td className="py-3 px-2">
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                          </td>
                          <td className="py-3 px-2 text-right font-semibold text-brand-700 text-xs tabular-nums whitespace-nowrap">
                            {formatRupiah(order.sellerEarning)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Stock alerts & Store health */}
        <div className="space-y-6">
          <section
            aria-labelledby="stock-alert-heading"
            className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card"
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={18} className="text-status-warning" aria-hidden="true" />
              <h2
                id="stock-alert-heading"
                className="text-sm font-bold text-text-primary"
              >
                Peringatan Stok Menipis
              </h2>
            </div>

            {lowStockAlerts.length === 0 ? (
              <p className="text-xs text-text-secondary">
                Semua varian aktif memiliki stok 15 item atau lebih (atau belum ada varian).
              </p>
            ) : (
              <>
                <p className="text-xs text-text-secondary mb-4">
                  Produk dengan varian stok di bawah 15 item:
                </p>
                <ul className="space-y-3">
                  {lowStockAlerts.map((alert) => (
                    <li
                      key={alert.productId}
                      className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-btn bg-surface-bg border border-surface-border"
                    >
                      <div className="min-w-0">
                        <span className="block font-medium text-text-primary truncate">
                          {alert.productName}
                        </span>
                        <span className="text-[11px] text-text-secondary">
                          Min. tersisa {alert.minStock} item
                        </span>
                      </div>
                      <Link
                        href={`/penjual/produk/${alert.productId}/stok`}
                        className="shrink-0 font-semibold text-status-warning hover:underline cursor-pointer"
                      >
                        Tambah Stok
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section
            aria-labelledby="store-status-heading"
            className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card"
          >
            <h2
              id="store-status-heading"
              className="text-sm font-bold text-text-primary mb-3"
            >
              Kesehatan Toko
            </h2>
            <div className="space-y-2 text-xs text-text-secondary">
              <div className="flex justify-between">
                <span>Rating Toko</span>
                <span className="font-bold text-text-primary tabular-nums">
                  {storeHealth.reviewCount > 0
                    ? `${storeHealth.ratingAvg.toFixed(1)} / 5.0 (${storeHealth.reviewCount})`
                    : "Belum ada ulasan"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tingkat Sukses Pengiriman</span>
                <span className="font-bold text-status-success tabular-nums">
                  {storeHealth.deliverySuccessRate !== null
                    ? `${storeHealth.deliverySuccessRate}%`
                    : "Belum ada data"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Klaim Garansi Terbuka</span>
                <span className="font-bold text-text-primary tabular-nums">
                  {storeHealth.openClaimsCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Terjual</span>
                <span className="font-bold text-text-primary tabular-nums">
                  {storeHealth.totalSold} item
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
