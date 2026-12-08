import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { formatRupiah } from "@/lib/utils";
import {
  Users,
  AlertTriangle,
  ShoppingBag,
  TrendingUp,
  Clock,
  Landmark,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Ringkasan Platform | Admin LootGim",
  robots: "noindex",
};

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Ringkasan Ekosistem LootGim
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Pantau volume transaksi escrow, permohonan verifikasi penjual, dan sengketa garansi secara terpusat.
        </p>
      </div>

      {/* 4 Platform Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Total GMV Bulan Ini</span>
            <span className="p-2 rounded-btn bg-emerald-50 text-emerald-600">
              <TrendingUp size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            {formatRupiah(142500000)}
          </div>
          <span className="text-xs text-status-success font-medium mt-1 block">
            Komisi platform: {formatRupiah(7125000)} (5%)
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Saldo Escrow Ditahan</span>
            <span className="p-2 rounded-btn bg-amber-50 text-amber-600">
              <Clock size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-status-warning">
            {formatRupiah(28400000)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Melindungi 342 pesanan aktif
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Verifikasi Toko Pending</span>
            <span className="p-2 rounded-btn bg-blue-50 text-blue-600">
              <Users size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-text-primary">3 Toko</div>
          <Link
            href="/admin/penjual"
            className="text-xs font-semibold text-brand-700 hover:underline mt-1 inline-flex items-center gap-1"
          >
            Tinjau Dokumen <ArrowRight size={11} />
          </Link>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Sengketa Terbuka</span>
            <span className="p-2 rounded-btn bg-red-50 text-status-error">
              <AlertTriangle size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-status-error">1 Klaim</div>
          <Link
            href="/admin/sengketa"
            className="text-xs font-semibold text-status-error hover:underline mt-1 inline-flex items-center gap-1"
          >
            Intervensi Admin <ArrowRight size={11} />
          </Link>
        </div>
      </div>

      {/* Action shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section
          aria-labelledby="pending-withdrawals-heading"
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-3"
        >
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h2 id="pending-withdrawals-heading" className="text-base font-bold text-text-primary flex items-center gap-2">
              <Landmark size={18} className="text-brand-700" />
              Permintaan Pencairan Dana
            </h2>
            <Link href="/admin/keuangan" className="text-xs font-semibold text-brand-700 hover:underline">
              Kelola
            </Link>
          </div>
          <p className="text-xs text-text-secondary">
            Ada 2 permintaan penarikan saldo penjual & affiliate yang siap ditransfer via flip/manual bank.
          </p>
          <div className="p-3 rounded-btn bg-surface-bg border border-surface-border flex items-center justify-between text-xs">
            <div>
              <span className="font-semibold text-text-primary block">
                Gudang Akun Nusantara (BCA)
              </span>
              <span className="text-text-secondary">Diajukan: 2 jam lalu</span>
            </div>
            <span className="font-bold text-brand-700">{formatRupiah(500000)}</span>
          </div>
        </section>

        <section
          aria-labelledby="quick-config-heading"
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-surface-border pb-3">
            <h2 id="quick-config-heading" className="text-base font-bold text-text-primary">
              Status Operasional Server
            </h2>
            <span className="inline-flex items-center gap-1 text-xs text-status-success font-semibold whitespace-nowrap shrink-0">
              <CheckCircle2 size={13} className="shrink-0" aria-hidden="true" />
              Semua Service Normal
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-btn bg-surface-bg border border-surface-border">
              <span className="text-text-secondary block">Gateway Pembayaran</span>
              <span className="font-semibold text-text-primary">Midtrans Snap OK</span>
            </div>
            <div className="p-2.5 rounded-btn bg-surface-bg border border-surface-border">
              <span className="text-text-secondary block">Provider PPOB</span>
              <span className="font-semibold text-text-primary">Digiflazz API OK</span>
            </div>
            <div className="p-2.5 rounded-btn bg-surface-bg border border-surface-border">
              <span className="text-text-secondary block">Redis & BullMQ</span>
              <span className="font-semibold text-text-primary">Worker Idle (0 queue)</span>
            </div>
            <div className="p-2.5 rounded-btn bg-surface-bg border border-surface-border">
              <span className="text-text-secondary block">Database MySQL</span>
              <span className="font-semibold text-text-primary">Healthy</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

