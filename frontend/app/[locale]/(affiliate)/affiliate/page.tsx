"use client";

import { useState } from "react";
import {
  TrendingUp,
  Copy,
  Check,
  MousePointerClick,
  ShoppingBag,
  Clock,
  Wallet,
  ArrowDownRight,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";
import { DUMMY_AFFILIATES } from "@/lib/dummy-data";

interface ClickStat {
  id: number;
  productName: string;
  clicks: number;
  orders: number;
  conversionRate: string;
  commissionEarned: number;
}

const DUMMY_CLICK_STATS: ClickStat[] = [
  {
    id: 1,
    productName: "Langganan AI Premium 1 Bulan",
    clicks: 142,
    orders: 18,
    conversionRate: "12.6%",
    commissionEarned: 229500,
  },
  {
    id: 2,
    productName: "Lisensi Office 2021 Original",
    clicks: 88,
    orders: 7,
    conversionRate: "7.9%",
    commissionEarned: 126000,
  },
  {
    id: 3,
    productName: "Voucher Game 180 Diamond",
    clicks: 310,
    orders: 34,
    conversionRate: "10.9%",
    commissionEarned: 119000,
  },
];

export default function AffiliateDashboardPage() {
  const affiliate = DUMMY_AFFILIATES[0];
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const referralLink = `https://lootgim.com/?ref=${affiliate.referralCode}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast("Link referral berhasil disalin ke clipboard!", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);

    if (isNaN(amount) || amount < 50000) {
      toast("Minimal penarikan komisi adalah Rp 50.000.", "warning");
      return;
    }

    if (amount > affiliate.balanceAvailable) {
      toast("Saldo komisi yang tersedia tidak mencukupi.", "error");
      return;
    }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    setWithdrawAmount("");
    setLoading(false);
    toast("Pengajuan penarikan komisi berhasil dibuat! Dana cair dalam 1x24 jam.", "success");
  };

  return (
    <div className="space-y-6">
      {/* Referral Link Banner */}
      <div className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4">
        <div>
          <span className="text-xs font-bold text-brand-700 tracking-wider uppercase block mb-1">
            Program Afiliasi LootGim
          </span>
          <h1 className="text-xl font-bold text-text-primary">
            Tautan Referral Anda
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Bagikan link ini ke media sosial atau komunitas. Cookie tracking aktif selama 30 hari.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 max-w-2xl">
          <input
            type="text"
            readOnly
            value={referralLink}
            className="flex-1 font-mono text-sm rounded-btn border border-surface-border bg-surface-bg px-4 py-2.5 text-text-primary select-all focus-visible:outline-2 focus-visible:outline-brand-700"
          />
          <Button variant="primary" onClick={handleCopyLink} className="sm:w-32">
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Tersalin" : "Salin Link"}
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Total Klik Link</span>
            <span className="p-2 rounded-btn bg-blue-50 text-blue-600">
              <MousePointerClick size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-text-primary">540</div>
          <span className="text-xs text-text-secondary mt-1 block">
            Periode 30 hari terakhir
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Total Pesanan Sukses</span>
            <span className="p-2 rounded-btn bg-emerald-50 text-emerald-600">
              <ShoppingBag size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-text-primary">59</div>
          <span className="text-xs text-status-success font-medium mt-1 block">
            Rata-rata konversi 10.9%
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Komisi Ditahan (Escrow)</span>
            <span className="p-2 rounded-btn bg-amber-50 text-amber-600">
              <Clock size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-status-warning">
            {formatRupiah(affiliate.balanceHeld)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Cair setelah pesanan selesai
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Komisi Dapat Ditarik</span>
            <span className="p-2 rounded-btn bg-brand-50 text-brand-700">
              <Wallet size={16} />
            </span>
          </div>
          <div className="text-2xl font-bold text-brand-700">
            {formatRupiah(affiliate.balanceAvailable)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Siap ditransfer ke rekening
          </span>
        </div>
      </div>

      {/* Table & Withdrawal Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Performance Table */}
        <section
          aria-labelledby="performance-heading"
          className="lg:col-span-2 rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h2 id="performance-heading" className="text-base font-bold text-text-primary">
              Performa Tautan Produk
            </h2>
            <span className="text-xs text-text-secondary">
              Update real-time
            </span>
          </div>

          {/* Mobile card list (< md) */}
          <ul className="divide-y divide-surface-border md:hidden" role="list">
            {DUMMY_CLICK_STATS.map((stat) => (
              <li key={stat.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-text-primary leading-snug">
                    {stat.productName}
                  </p>
                  <span className="text-sm font-bold text-brand-700 tabular-nums shrink-0">
                    {formatRupiah(stat.commissionEarned)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-btn bg-surface-bg p-2.5 text-xs">
                  <div>
                    <span className="block text-[11px] text-text-secondary">Klik</span>
                    <span className="font-mono font-semibold text-text-primary">{stat.clicks}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-text-secondary">Pesanan</span>
                    <span className="font-mono font-semibold text-text-primary">{stat.orders}</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-text-secondary">Konversi</span>
                    <span className="font-semibold text-status-success">{stat.conversionRate}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm" role="table">
              <thead>
                <tr className="border-b border-surface-border bg-surface-bg/50 text-xs text-text-secondary">
                  <th className="py-2.5 px-3">Produk</th>
                  <th className="py-2.5 px-3 text-center">Klik</th>
                  <th className="py-2.5 px-3 text-center">Pesanan</th>
                  <th className="py-2.5 px-3 text-center">Konversi</th>
                  <th className="py-2.5 px-3 text-right">Komisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {DUMMY_CLICK_STATS.map((stat) => (
                  <tr key={stat.id} className="hover:bg-surface-bg/40 text-xs">
                    <td className="py-3 px-3 font-medium text-text-primary">
                      {stat.productName}
                    </td>
                    <td className="py-3 px-3 text-center font-mono">{stat.clicks}</td>
                    <td className="py-3 px-3 text-center font-mono">{stat.orders}</td>
                    <td className="py-3 px-3 text-center font-medium text-status-success">
                      {stat.conversionRate}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-brand-700 tabular-nums whitespace-nowrap">
                      {formatRupiah(stat.commissionEarned)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Withdrawal Form */}
        <form
          onSubmit={handleWithdraw}
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Tarik Komisi Afiliasi
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Pencairan ke rekening BCA / Mandiri / e-Wallet terdaftar.
            </p>
          </div>

          <Input
            label="Nominal Pencairan (Rp)"
            type="number"
            placeholder="Minimal 50000"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            hint="Min. penarikan Rp 50.000"
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            <ArrowDownRight size={16} />
            Tarik Komisi
          </Button>

          <p className="text-[11px] text-text-secondary text-center leading-relaxed">
            Permintaan diproses tim keuangan maksimal 1x24 jam kerja.
          </p>
        </form>
      </div>
    </div>
  );
}

