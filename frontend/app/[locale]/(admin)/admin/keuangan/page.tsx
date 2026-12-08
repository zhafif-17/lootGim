"use client";

import { useState } from "react";
import { formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { Modal } from "@/components/ui/Modal";
import { DUMMY_WITHDRAWALS } from "@/lib/dummy-data";
import { Check, X, Eye, Store, User } from "lucide-react";

interface Withdrawal {
  id: number;
  actorType: "SELLER" | "AFFILIATE";
  actorName: string;
  amount: number;
  method: string;
  destinationName: string;
  accountNumber: string;
  accountName: string;
  status: "REQUESTED" | "COMPLETED" | "REJECTED";
  createdAt: string;
}

export default function AdminKeuanganPage() {
  const { toast } = useToast();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>(DUMMY_WITHDRAWALS);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(
    null
  );

  const handleApprovePayout = (id: number) => {
    setWithdrawals((prev) =>
      prev.map((w) => (w.id === id ? { ...w, status: "COMPLETED" } : w))
    );
    setSelectedWithdrawal(null);
    toast("Pencairan dana dikonfirmasi! Bukti transfer tersimpan.", "success");
  };

  const handleRejectPayout = (id: number) => {
    const reason = prompt("Alasan penolakan:");
    if (!reason) return;

    setWithdrawals((prev) =>
      prev.map((w) => (w.id === id ? { ...w, status: "REJECTED" } : w))
    );
    setSelectedWithdrawal(null);
    toast("Permintaan pencairan dana ditolak. Saldo dikembalikan ke akun.", "warning");
  };

  const totalPending = withdrawals
    .filter((w) => w.status === "REQUESTED")
    .reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Pencairan Dana (Disbursement)
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Konfirmasi penarikan saldo dompet penjual & komisi affiliate via rekening bank.
          </p>
        </div>

        <div className="rounded-btn bg-amber-50 border border-amber-200 px-4 py-2 text-left shrink-0">
          <span className="text-[11px] text-text-secondary block">Total Antrian Pencairan:</span>
          <span className="text-sm font-bold text-status-warning">
            {formatRupiah(totalPending)}
          </span>
        </div>
      </div>

      {/* Mobile card list (< md) */}
      <ul className="space-y-3 md:hidden" role="list" aria-label="Daftar pencairan dana">
        {withdrawals.map((w) => {
          const isPending = w.status === "REQUESTED";

          return (
            <li
              key={w.id}
              className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
            >
              <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary">
                    {w.actorName}
                  </p>
                  <p className="mt-0.5 text-xs text-text-secondary flex items-center gap-1">
                    {w.actorType === "SELLER" ? (
                      <Store size={12} className="shrink-0" aria-hidden="true" />
                    ) : (
                      <User size={12} className="shrink-0" aria-hidden="true" />
                    )}
                    {w.actorType === "SELLER"
                      ? "Penjual Marketplace"
                      : "Mitra Affiliate"}
                  </p>
                </div>
                <Badge
                  variant={
                    isPending ? "warning" : w.status === "COMPLETED" ? "success" : "error"
                  }
                  className="shrink-0"
                >
                  {isPending
                    ? "Menunggu Transfer"
                    : w.status === "COMPLETED"
                      ? "Selesai Ditransfer"
                      : "Ditolak"}
                </Badge>
              </div>

              <div className="text-xs space-y-0.5">
                <span className="block text-[11px] text-text-secondary">
                  Rekening Tujuan
                </span>
                <p className="font-mono font-medium text-text-primary">
                  {w.destinationName} - {w.accountNumber}
                </p>
                <p className="text-text-secondary">a.n. {w.accountName}</p>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-surface-border pt-3">
                <div>
                  <span className="block text-[11px] text-text-secondary">Nominal</span>
                  <span className="text-sm font-bold text-brand-700 tabular-nums">
                    {formatRupiah(w.amount)}
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setSelectedWithdrawal(w)}
                >
                  <Eye size={14} aria-hidden="true" />
                  Proses
                </Button>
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
                <th className="py-3 px-4">Nama Pemohon &amp; Peran</th>
                <th className="py-3 px-4">Rekening Tujuan Transfer</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Nominal Pencairan
                </th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {withdrawals.map((w) => {
                const isPending = w.status === "REQUESTED";

                return (
                  <tr key={w.id} className="hover:bg-surface-bg/40 text-xs">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-text-primary text-sm block">
                        {w.actorName}
                      </span>
                      <span className="text-text-secondary flex items-center gap-1 mt-0.5">
                        {w.actorType === "SELLER" ? (
                          <Store size={12} />
                        ) : (
                          <User size={12} />
                        )}
                        {w.actorType === "SELLER"
                          ? "Penjual Marketplace"
                          : "Mitra Affiliate"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                      <span className="text-text-primary block font-medium">
                        {w.destinationName} - {w.accountNumber}
                      </span>
                      <span className="text-text-secondary text-[11px]">
                        a.n. {w.accountName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-brand-700 tabular-nums whitespace-nowrap">
                      {formatRupiah(w.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <Badge
                        variant={
                          isPending
                            ? "warning"
                            : w.status === "COMPLETED"
                              ? "success"
                              : "error"
                        }
                      >
                        {isPending
                          ? "Menunggu Transfer"
                          : w.status === "COMPLETED"
                            ? "Selesai Ditransfer"
                            : "Ditolak"}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedWithdrawal(w)}
                      >
                        <Eye size={13} />
                        Proses
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payout Modal */}
      {selectedWithdrawal && (
        <Modal
          open={!!selectedWithdrawal}
          onClose={() => setSelectedWithdrawal(null)}
          title={`Proses Transfer: ${selectedWithdrawal.actorName}`}
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-btn bg-surface-bg border border-surface-border text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-text-secondary">Penerima:</span>
                <span className="font-semibold text-text-primary">
                  {selectedWithdrawal.actorName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Jenis Akun:</span>
                <span className="font-medium text-text-primary">
                  {selectedWithdrawal.actorType}
                </span>
              </div>
              <div className="flex justify-between border-t border-surface-border pt-1.5">
                <span className="text-text-secondary">Bank Tujuan:</span>
                <span className="font-bold text-text-primary">
                  {selectedWithdrawal.destinationName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Nomor Rekening:</span>
                <span className="font-mono font-bold text-text-primary select-all">
                  {selectedWithdrawal.accountNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Atas Nama:</span>
                <span className="font-semibold text-text-primary">
                  {selectedWithdrawal.accountName}
                </span>
              </div>
              <div className="flex justify-between border-t border-surface-border pt-1.5">
                <span className="text-text-secondary font-bold">Nominal Bersih:</span>
                <span className="text-base font-bold text-brand-700">
                  {formatRupiah(selectedWithdrawal.amount)}
                </span>
              </div>
            </div>

            {selectedWithdrawal.status === "REQUESTED" ? (
              <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => handleRejectPayout(selectedWithdrawal.id)}
                >
                  <X size={15} />
                  Tolak Pencairan
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleApprovePayout(selectedWithdrawal.id)}
                >
                  <Check size={15} />
                  Konfirmasi Sudah Transfer
                </Button>
              </div>
            ) : (
              <div className="p-3 rounded-btn bg-surface-bg text-center text-xs text-text-secondary border border-surface-border">
                Permintaan penarikan ini sudah selesai diproses (
                {selectedWithdrawal.status}).
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
