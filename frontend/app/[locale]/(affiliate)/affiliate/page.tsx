"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, Check, Clock, Copy, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  createAffiliateWithdrawal,
  getAffiliateWithdrawals,
  type WithdrawalItem,
  type WithdrawalMethod,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const STATUS_BADGE: Record<
  string,
  { label: string; variant: "warning" | "success" | "error" }
> = {
  REQUESTED: { label: "Menunggu Proses", variant: "warning" },
  PAID: { label: "Sudah Ditransfer", variant: "success" },
  REJECTED: { label: "Ditolak", variant: "error" },
};

export default function AffiliateDashboardPage() {
  const { toast } = useToast();
  const [minAmount, setMinAmount] = useState(50000);
  const [affiliate, setAffiliate] = useState<{
    id: number;
    referralCode: string;
    ownerName: string;
    balanceHeld: number;
    balanceAvailable: number;
  } | null>(null);
  const [history, setHistory] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [method, setMethod] = useState<WithdrawalMethod>("BANK");
  const [destinationName, setDestinationName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAffiliateWithdrawals();
      setMinAmount(res.minAmount);
      setAffiliate(res.affiliate);
      setHistory(res.items);
      setAccountName((prev) => prev || res.affiliate.ownerName || "");
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat data affiliator.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const referralLink = affiliate
    ? `${origin}/?ref=${encodeURIComponent(affiliate.referralCode)}`
    : "";

  const handleCopyLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast("Tautan referral berhasil disalin.", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Gagal menyalin tautan referral.", "error");
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affiliate) return;

    const amount = Number(withdrawAmount);
    if (!Number.isInteger(amount) || amount < minAmount) {
      toast(
        `Minimal penarikan komisi adalah ${formatRupiah(minAmount)}.`,
        "warning",
      );
      return;
    }

    if (amount > affiliate.balanceAvailable) {
      toast("Saldo komisi yang tersedia tidak mencukupi.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await createAffiliateWithdrawal({
        amount,
        method,
        destinationName: destinationName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
      });
      toast("Pengajuan penarikan komisi berhasil dikirim.", "success");
      setWithdrawAmount("");
      await loadData();
    } catch (err: any) {
      const msg = err?.body?.message;
      toast(
        Array.isArray(msg)
          ? msg.join(", ")
          : msg ?? "Gagal mengajukan penarikan komisi.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="rounded-card border border-surface-border bg-surface-card p-6 text-sm text-text-secondary"
      >
        Memuat dashboard affiliator...
      </div>
    );
  }

  if (error || !affiliate) {
    return (
      <div className="rounded-card border border-status-error/30 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p role="alert" className="text-sm text-status-error">
          {error ?? "Data affiliator tidak tersedia."}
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
    );
  }

  return (
    <div className="space-y-6">
      {/* Referral Link Banner */}
      <div className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4">
        <div>
          <span className="text-xs font-bold text-brand-700 tracking-wider uppercase block mb-1">
            Program Afiliasi LootGim ({affiliate.ownerName})
          </span>
          <h1 className="text-xl font-bold text-text-primary">
            Tautan Referral Anda ({affiliate.referralCode})
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Bagikan tautan berikut untuk memperoleh komisi dari transaksi produk yang diselesaikan melalui referral Anda.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 max-w-2xl">
          <input
            type="text"
            readOnly
            aria-label="Tautan referral Anda"
            value={referralLink}
            className="flex-1 min-h-[44px] font-mono text-sm rounded-btn border border-surface-border bg-surface-bg px-4 py-2.5 text-text-primary select-all focus-visible:outline-2 focus-visible:outline-brand-700"
          />
          <Button
            type="button"
            variant="primary"
            onClick={handleCopyLink}
            className="sm:w-36 cursor-pointer"
          >
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? "Tersalin" : "Salin Link"}
          </Button>
        </div>
      </div>

      {/* Balances */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Komisi Ditahan (Escrow)</span>
            <span className="p-2 rounded-btn bg-amber-50 text-amber-600">
              <Clock size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-bold text-status-warning tabular-nums">
            {formatRupiah(affiliate.balanceHeld)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Dilepas setelah pesanan berstatus selesai
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card">
          <div className="flex items-center justify-between text-text-secondary mb-2">
            <span className="text-xs font-medium">Komisi Dapat Ditarik</span>
            <span className="p-2 rounded-btn bg-brand-50 text-brand-700">
              <Wallet size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-bold text-brand-700 tabular-nums">
            {formatRupiah(affiliate.balanceAvailable)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Minimal penarikan {formatRupiah(minAmount)}
          </span>
        </div>
      </div>

      {/* History & Withdrawal Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section
          aria-labelledby="withdraw-history-heading"
          className="lg:col-span-2 rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <h2
            id="withdraw-history-heading"
            className="text-base font-bold text-text-primary border-b border-surface-border pb-3"
          >
            Riwayat Penarikan Komisi
          </h2>

          {history.length === 0 ? (
            <EmptyState
              variant="orders"
              title="Belum ada riwayat penarikan"
              description="Pengajuan penarikan komisi Anda akan tampil di sini beserta status pencairannya."
            />
          ) : (
            <ul className="divide-y divide-surface-border" role="list">
              {history.map((w) => {
                const badge = STATUS_BADGE[w.status] ?? {
                  label: w.status,
                  variant: "warning" as const,
                };
                return (
                  <li key={w.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {w.destinationName} ({w.method}) - {w.accountNumber}
                      </span>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-text-secondary">
                      <span>
                        a.n. {w.accountName} |{" "}
                        {new Date(w.createdAt).toLocaleString("id-ID")}
                      </span>
                      <span className="font-bold text-brand-700 tabular-nums">
                        {formatRupiah(w.amount)}
                      </span>
                    </div>
                    {w.rejectNote && (
                      <p className="text-xs text-status-error">
                        Alasan ditolak: {w.rejectNote}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleWithdraw}
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Tarik Komisi Afiliasi
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Nama pemilik rekening/e-wallet wajib sama dengan nama profil ({affiliate.ownerName}).
            </p>
          </div>

          <div>
            <label
              htmlFor="aff-withdraw-method"
              className="text-sm font-medium text-text-primary block mb-1"
            >
              Metode Tujuan
            </label>
            <select
              id="aff-withdraw-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as WithdrawalMethod)}
              className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3.5 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
            >
              <option value="BANK">Transfer Bank</option>
              <option value="EWALLET">E-Wallet</option>
            </select>
          </div>

          <Input
            label={method === "BANK" ? "Nama Bank" : "Penyedia E-Wallet"}
            placeholder={method === "BANK" ? "BCA / Mandiri / BRI" : "GoPay / DANA / OVO"}
            value={destinationName}
            onChange={(e) => setDestinationName(e.target.value)}
            required
          />

          <Input
            label={method === "BANK" ? "Nomor Rekening" : "Nomor HP E-Wallet"}
            placeholder="Nomor tujuan transfer"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            required
          />

          <Input
            label="Nama Pemilik Rekening"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            required
          />

          <Input
            label="Nominal Pencairan (Rp)"
            type="number"
            min={minAmount}
            max={affiliate.balanceAvailable}
            placeholder={String(minAmount)}
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            hint={`Min. penarikan ${formatRupiah(minAmount)}`}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            disabled={submitting || affiliate.balanceAvailable < minAmount}
            className="cursor-pointer"
          >
            <ArrowDownRight size={16} aria-hidden="true" />
            Tarik Komisi
          </Button>
        </form>
      </div>
    </div>
  );
}
