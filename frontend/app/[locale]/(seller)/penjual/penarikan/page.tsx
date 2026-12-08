"use client";

import { useState } from "react";
import { Wallet, ArrowDownRight, Clock, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";
import { DUMMY_SELLERS, DUMMY_WITHDRAWALS } from "@/lib/dummy-data";

export default function PenarikanPenjualPage() {
  const seller = DUMMY_SELLERS[0];
  const { toast } = useToast();
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState(
    DUMMY_WITHDRAWALS.filter((w) => w.actorType === "SELLER")
  );

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);

    if (isNaN(amount) || amount < 50000) {
      toast("Minimal penarikan saldo adalah Rp 50.000.", "warning");
      return;
    }

    if (amount > seller.balanceAvailable) {
      toast("Saldo yang dapat ditarik tidak mencukupi.", "error");
      return;
    }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));

    const newW = {
      id: Date.now(),
      actorType: "SELLER" as const,
      actorName: seller.name,
      amount: amount,
      method: "Bank Transfer",
      destinationName: seller.bankName,
      accountNumber: seller.bankAccountNumber,
      accountName: seller.bankAccountName,
      status: "REQUESTED" as const,
      createdAt: new Date().toISOString(),
    };

    setHistory((prev) => [newW, ...prev]);
    setWithdrawAmount("");
    setLoading(false);
    toast("Permintaan penarikan dana berhasil dibuat! Diproses 1x24 jam.", "success");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Penarikan Saldo Toko
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Tarik penghasilan penjualan Anda ke rekening bank terdaftar.
        </p>
      </div>

      {/* Saldo Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Available Balance */}
        <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-4 space-y-1">
          <p className="text-xs text-text-secondary uppercase tracking-wide">
            Saldo Dapat Ditarik
          </p>
          <div className="text-3xl font-bold text-brand-700">
            {formatRupiah(seller.balanceAvailable)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Minimal penarikan Rp 50.000
          </span>
        </div>

        {/* Held Balance */}
        <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-4 space-y-1">
          <p className="text-xs text-text-secondary uppercase tracking-wide">
            Saldo Ditahan (Pesanan Proses)
          </p>
          <div className="text-3xl font-bold text-status-warning">
            {formatRupiah(seller.balanceHeld)}
          </div>
          <span className="text-xs text-text-secondary mt-1 block">
            Tersedia saat pesanan selesai
          </span>
        </div>
      </div>

      {/* Withdrawal Form */}
      <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-text-primary mb-4">
            Ajukan Penarikan Dana
          </h2>

          <form onSubmit={handleWithdraw} className="space-y-4">
            {/* Destination Bank */}
            <div>
              <label className="text-xs font-semibold text-text-primary block mb-2">
                Rekening Tujuan
              </label>
              <div className="rounded-btn border border-surface-border bg-surface-bg p-3 text-sm">
                <p className="font-semibold text-text-primary">
                  {seller.bankName}
                </p>
                <p className="text-text-secondary text-xs mt-0.5">
                  {seller.bankAccountNumber}
                </p>
                <p className="text-text-secondary text-xs mt-1">
                  a.n. {seller.bankAccountName}
                </p>
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <label className="text-xs font-semibold text-text-primary block mb-2">
                Jumlah Penarikan (Rp)
              </label>
              <Input
                type="number"
                placeholder="50000"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                min="50000"
                max={seller.balanceAvailable}
                step="1000"
              />
              <p className="text-xs text-text-secondary mt-2">
                Maksimal: {formatRupiah(seller.balanceAvailable)}
              </p>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading || !withdrawAmount}
              className="w-full"
            >
              {loading ? "Memproses..." : "Ajukan Penarikan Dana"}
            </Button>

            <div className="p-3 rounded-btn bg-blue-50 border border-blue-200 text-xs text-blue-700 space-y-1">
              <p className="font-semibold">Info Penting:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Proses verifikasi admin 1x24 jam</li>
                <li>Transfer langsung ke rekening bank terdaftar</li>
                <li>Minimal penarikan Rp 50.000</li>
              </ul>
            </div>
          </form>
        </div>
      </div>

      {/* History */}
      <div className="rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
        <div className="p-4 border-b border-surface-border">
          <h2 className="text-sm font-bold text-text-primary">
            Riwayat Penarikan Dana
          </h2>
        </div>
        {/* Mobile card list (< md) */}
        <ul className="divide-y divide-surface-border md:hidden" role="list">
          {history.map((w) => (
            <li key={w.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    {w.destinationName}
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {new Date(w.createdAt).toLocaleDateString("id-ID")}
                  </p>
                </div>
                <Badge
                  variant={
                    w.status === "REQUESTED"
                      ? "warning"
                      : w.status === "COMPLETED"
                        ? "success"
                        : "error"
                  }
                >
                  {w.status === "REQUESTED"
                    ? "Diproses"
                    : w.status === "COMPLETED"
                      ? "Berhasil"
                      : "Ditolak"}
                </Badge>
              </div>
              <div className="text-sm font-bold text-brand-700">
                {formatRupiah(w.amount)}
              </div>
            </li>
          ))}
        </ul>

        {/* Desktop table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs" role="table">
            <thead>
              <tr className="bg-surface-bg/50 text-text-secondary border-b border-surface-border">
                <th className="py-3 px-4">Bank Tujuan</th>
                <th className="py-3 px-4">Tanggal Pengajuan</th>
                <th className="py-3 px-4 text-right">Nominal</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {history.map((w) => (
                <tr key={w.id} className="hover:bg-surface-bg/40">
                  <td className="py-3.5 px-4">
                    <span className="text-text-secondary text-[11px]">a.n. {w.accountName}</span>
                  </td>
                  <td className="py-3.5 px-4 text-text-secondary">
                    {new Date(w.createdAt).toLocaleDateString("id-ID")}
                  </td>
                  <td className="py-3.5 px-4 text-right text-xs font-bold text-brand-700 tabular-nums whitespace-nowrap">
                    {formatRupiah(w.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <Badge
                      variant={
                        w.status === "REQUESTED"
                          ? "warning"
                          : w.status === "COMPLETED"
                            ? "success"
                            : "error"
                      }
                    >
                      {w.status === "REQUESTED"
                        ? "Diproses"
                        : w.status === "COMPLETED"
                          ? "Berhasil"
                          : "Ditolak"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
