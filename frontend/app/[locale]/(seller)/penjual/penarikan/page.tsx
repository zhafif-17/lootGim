"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  createSellerWithdrawal,
  getSellerWithdrawals,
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

export default function PenarikanPenjualPage() {
  const { toast } = useToast();
  const [minAmount, setMinAmount] = useState(50000);
  const [seller, setSeller] = useState<{
    id: number;
    storeName: string;
    ownerName: string;
    status: string;
    bankName: string | null;
    bankAccountNumber: string | null;
    bankAccountName: string | null;
    balanceHeld: number;
    balanceAvailable: number;
  } | null>(null);
  const [history, setHistory] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      const res = await getSellerWithdrawals();
      setMinAmount(res.minAmount);
      setSeller(res.seller);
      setHistory(res.items);
      setDestinationName((prev) => prev || res.seller.bankName || "");
      setAccountNumber((prev) => prev || res.seller.bankAccountNumber || "");
      setAccountName(
        (prev) =>
          prev || res.seller.bankAccountName || res.seller.ownerName || "",
      );
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat data penarikan saldo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMethodChange = (next: WithdrawalMethod) => {
    setMethod(next);
    if (next === "BANK" && seller) {
      setDestinationName(seller.bankName ?? "");
      setAccountNumber(seller.bankAccountNumber ?? "");
    } else if (next === "EWALLET") {
      setDestinationName("");
      setAccountNumber("");
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seller) return;

    const amount = Number(withdrawAmount);
    if (!Number.isInteger(amount) || amount < minAmount) {
      toast(
        `Minimal penarikan saldo adalah ${formatRupiah(minAmount)}.`,
        "warning",
      );
      return;
    }

    if (amount > seller.balanceAvailable) {
      toast("Saldo yang dapat ditarik tidak mencukupi.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await createSellerWithdrawal({
        amount,
        method,
        destinationName: destinationName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
      });
      toast("Permintaan penarikan dana berhasil diajukan.", "success");
      setWithdrawAmount("");
      await loadData();
    } catch (err: any) {
      const msg = err?.body?.message;
      toast(
        Array.isArray(msg)
          ? msg.join(", ")
          : msg ?? "Gagal mengajukan penarikan dana.",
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
        Memuat data penarikan dana toko...
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="rounded-card border border-status-error/30 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p role="alert" className="text-sm text-status-error">
          {error ?? "Data penarikan toko tidak ditemukan."}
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

  const canSubmit = seller.status === "VERIFIED";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Penarikan Saldo Toko
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Tarik saldo tersedia dari pesanan selesai ke rekening bank atau e-wallet terdaftar.
        </p>
      </div>

      {/* Saldo Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-4 space-y-1">
          <p className="text-xs text-text-secondary uppercase tracking-wide">
            Saldo Dapat Ditarik
          </p>
          <div className="text-3xl font-bold text-brand-700 tabular-nums">
            {formatRupiah(seller.balanceAvailable)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Minimal penarikan {formatRupiah(minAmount)}
          </span>
        </div>

        <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-4 space-y-1">
          <p className="text-xs text-text-secondary uppercase tracking-wide">
            Saldo Ditahan (Escrow)
          </p>
          <div className="text-3xl font-bold text-status-warning tabular-nums">
            {formatRupiah(seller.balanceHeld)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Tersedia setelah pesanan selesai atau lewat masa garansi
          </span>
        </div>
      </div>

      {/* Withdrawal Form */}
      <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-5 space-y-4">
        <h2 className="text-sm font-bold text-text-primary">
          Ajukan Penarikan Dana
        </h2>

        {!canSubmit && (
          <div className="rounded-btn border border-status-warning/40 bg-amber-50 p-3 text-xs text-amber-800">
            Toko berstatus <strong>{seller.status}</strong>. Selesaikan verifikasi toko menjadi VERIFIED sebelum mengajukan penarikan dana.
          </div>
        )}

        <form onSubmit={handleWithdraw} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="withdraw-method"
                className="text-sm font-medium text-text-primary block mb-1"
              >
                Metode Tujuan
              </label>
              <select
                id="withdraw-method"
                value={method}
                onChange={(e) =>
                  handleMethodChange(e.target.value as WithdrawalMethod)
                }
                className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3.5 py-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
              >
                <option value="BANK">Transfer Bank</option>
                <option value="EWALLET">E-Wallet</option>
              </select>
            </div>

            <Input
              label={method === "BANK" ? "Nama Bank" : "Penyedia E-Wallet"}
              placeholder={method === "BANK" ? "Contoh: BCA, Mandiri, BRI" : "Contoh: GoPay, DANA, OVO"}
              value={destinationName}
              onChange={(e) => setDestinationName(e.target.value)}
              required
            />

            <Input
              label={method === "BANK" ? "Nomor Rekening" : "Nomor HP E-Wallet"}
              placeholder={method === "BANK" ? "Contoh: 1234567890" : "Contoh: 081234567890"}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
            />

            <Input
              label="Nama Pemilik Rekening / Akun"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              hint={`Harus sesuai nama verifikasi toko (${seller.bankAccountName || seller.ownerName})`}
              required
            />
          </div>

          <Input
            label="Jumlah Penarikan (Rp)"
            type="number"
            placeholder={String(minAmount)}
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            min={minAmount}
            max={seller.balanceAvailable}
            hint={`Maksimal yang dapat ditarik: ${formatRupiah(seller.balanceAvailable)}`}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            disabled={!canSubmit || submitting || seller.balanceAvailable < minAmount}
            className="w-full cursor-pointer"
          >
            Ajukan Penarikan Dana
          </Button>
        </form>
      </div>

      {/* History */}
      <div className="rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
        <div className="p-4 border-b border-surface-border">
          <h2 className="text-sm font-bold text-text-primary">
            Riwayat Penarikan Dana
          </h2>
        </div>

        {history.length === 0 ? (
          <div className="p-6">
            <EmptyState
              variant="orders"
              title="Belum ada riwayat penarikan"
              description="Pengajuan penarikan saldo toko Anda akan muncul di sini."
            />
          </div>
        ) : (
          <>
            {/* Mobile card list */}
            <ul className="divide-y divide-surface-border md:hidden" role="list">
              {history.map((w) => {
                const badge = STATUS_BADGE[w.status] ?? {
                  label: w.status,
                  variant: "warning" as const,
                };
                return (
                  <li key={w.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">
                          {w.destinationName} ({w.method})
                        </p>
                        <p className="text-xs text-text-secondary mt-0.5">
                          {w.accountNumber} a.n. {w.accountName}
                        </p>
                        <p className="text-[11px] text-text-secondary mt-0.5">
                          {new Date(w.createdAt).toLocaleDateString("id-ID")}
                        </p>
                      </div>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                    <div className="text-sm font-bold text-brand-700 tabular-nums">
                      {formatRupiah(w.amount)}
                    </div>
                    {w.rejectNote && (
                      <p className="text-xs text-status-error">
                        Alasan: {w.rejectNote}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs" role="table">
                <thead>
                  <tr className="bg-surface-bg/50 text-text-secondary border-b border-surface-border">
                    <th className="py-3 px-4">Tujuan Transfer</th>
                    <th className="py-3 px-4">Tanggal Pengajuan</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {history.map((w) => {
                    const badge = STATUS_BADGE[w.status] ?? {
                      label: w.status,
                      variant: "warning" as const,
                    };
                    return (
                      <tr key={w.id} className="hover:bg-surface-bg/40">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-text-primary">
                            {w.destinationName} ({w.method})
                          </div>
                          <div className="text-text-secondary text-[11px]">
                            {w.accountNumber} a.n. {w.accountName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                          {new Date(w.createdAt).toLocaleString("id-ID")}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-bold text-brand-700 tabular-nums whitespace-nowrap">
                          {formatRupiah(w.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4 text-text-secondary">
                          {w.rejectNote ?? "-"}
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
    </div>
  );
}
