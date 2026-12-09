"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Eye, Store, User, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  getAdminWithdrawals,
  processAdminWithdrawal,
  type AdminWithdrawalItem,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const FILTER_OPTIONS = [
  { value: "ALL", label: "Semua" },
  { value: "REQUESTED", label: "Menunggu Transfer" },
  { value: "PAID", label: "Sudah Ditransfer" },
  { value: "REJECTED", label: "Ditolak" },
];

export default function AdminKeuanganPage() {
  const { toast } = useToast();
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawalItem[]>([]);
  const [totalPendingAmount, setTotalPendingAmount] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedWithdrawal, setSelectedWithdrawal] =
    useState<AdminWithdrawalItem | null>(null);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [processing, setProcessing] = useState(false);

  const loadWithdrawals = useCallback(async (filter: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminWithdrawals(filter);
      setWithdrawals(res.items);
      setTotalPendingAmount(res.totalPendingAmount);
    } catch (err: any) {
      setError(err?.body?.message ?? "Gagal memuat daftar penarikan dana.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWithdrawals(statusFilter);
  }, [statusFilter, loadWithdrawals]);

  const openProcessModal = (w: AdminWithdrawalItem) => {
    setSelectedWithdrawal(w);
    setRejectMode(false);
    setRejectNote("");
  };

  const handleApprovePayout = async (id: number) => {
    setProcessing(true);
    try {
      await processAdminWithdrawal(id, { status: "PAID" });
      toast("Penarikan dana ditandai PAID (sudah ditransfer).", "success");
      setSelectedWithdrawal(null);
      await loadWithdrawals(statusFilter);
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal memproses persetujuan penarikan.",
        "error",
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectPayout = async (id: number) => {
    const cleanNote = rejectNote.trim();
    if (cleanNote.length < 5) {
      toast("Alasan penolakan minimal 5 karakter.", "warning");
      return;
    }
    setProcessing(true);
    try {
      await processAdminWithdrawal(id, {
        status: "REJECTED",
        rejectNote: cleanNote,
      });
      toast(
        "Permintaan penarikan ditolak dan saldo dikembalikan ke akun pemohon.",
        "info",
      );
      setSelectedWithdrawal(null);
      await loadWithdrawals(statusFilter);
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menolak permintaan penarikan.", "error");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Pencairan Dana (Disbursement)
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Konfirmasi transfer pencairan saldo penjual dan komisi affiliate atau tolak beserta alasannya.
          </p>
        </div>

        <div className="rounded-btn bg-amber-50 border border-amber-200 px-4 py-2 text-left shrink-0">
          <span className="text-[11px] text-text-secondary block">
            Total Antrian Pencairan:
          </span>
          <span className="text-sm font-bold text-status-warning tabular-nums">
            {formatRupiah(totalPendingAmount)}
          </span>
        </div>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter status pencairan"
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

      {loading ? (
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 text-sm text-text-secondary"
        >
          Memuat daftar permintaan pencairan dana...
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
            onClick={() => void loadWithdrawals(statusFilter)}
            className="cursor-pointer w-fit"
          >
            Coba Lagi
          </Button>
        </div>
      ) : withdrawals.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-6">
          <EmptyState
            variant="orders"
            title="Tidak ada permintaan pencairan"
            description="Belum ada pengajuan penarikan dana pada filter status ini."
          />
        </div>
      ) : (
        <>
          {/* Mobile card list (< md) */}
          <ul
            className="space-y-3 md:hidden"
            role="list"
            aria-label="Daftar pencairan dana"
          >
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
                        isPending ? "warning" : w.status === "PAID" ? "success" : "error"
                      }
                      className="shrink-0"
                    >
                      {isPending
                        ? "Menunggu Transfer"
                        : w.status === "PAID"
                          ? "Sudah Ditransfer"
                          : "Ditolak"}
                    </Badge>
                  </div>

                  <div className="text-xs space-y-0.5">
                    <span className="block text-[11px] text-text-secondary">
                      Rekening / E-Wallet Tujuan ({w.method})
                    </span>
                    <p className="font-mono font-medium text-text-primary">
                      {w.destinationName} - {w.accountNumber}
                    </p>
                    <p className="text-text-secondary">a.n. {w.accountName}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-surface-border pt-3">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Nominal
                      </span>
                      <span className="text-sm font-bold text-brand-700 tabular-nums">
                        {formatRupiah(w.amount)}
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => openProcessModal(w)}
                      className="cursor-pointer"
                    >
                      <Eye size={14} aria-hidden="true" />
                      {isPending ? "Proses" : "Detail"}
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
                    <th className="py-3 px-4">Pemohon &amp; Peran</th>
                    <th className="py-3 px-4">Tujuan Transfer</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      Nominal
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
                              <Store size={12} aria-hidden="true" />
                            ) : (
                              <User size={12} aria-hidden="true" />
                            )}
                            {w.actorType === "SELLER"
                              ? "Penjual Marketplace"
                              : "Mitra Affiliate"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                          <span className="text-text-primary block font-medium">
                            {w.destinationName} ({w.method}) - {w.accountNumber}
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
                                : w.status === "PAID"
                                  ? "success"
                                  : "error"
                            }
                          >
                            {isPending
                              ? "Menunggu Transfer"
                              : w.status === "PAID"
                                ? "Sudah Ditransfer"
                                : "Ditolak"}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openProcessModal(w)}
                            className="cursor-pointer"
                          >
                            <Eye size={13} aria-hidden="true" />
                            {isPending ? "Proses" : "Detail"}
                          </Button>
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

      {/* Payout Modal */}
      {selectedWithdrawal && (
        <Modal
          open={!!selectedWithdrawal}
          onClose={() => setSelectedWithdrawal(null)}
          title={`Proses Transfer #${selectedWithdrawal.id}: ${selectedWithdrawal.actorName}`}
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
                <span className="text-text-secondary">Tujuan ({selectedWithdrawal.method}):</span>
                <span className="font-bold text-text-primary">
                  {selectedWithdrawal.destinationName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Nomor Rekening / Akun:</span>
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
                <span className="text-base font-bold text-brand-700 tabular-nums">
                  {formatRupiah(selectedWithdrawal.amount)}
                </span>
              </div>
            </div>

            {selectedWithdrawal.status === "REQUESTED" ? (
              rejectMode ? (
                <div className="space-y-3 border-t border-surface-border pt-3">
                  <label
                    htmlFor="reject-note"
                    className="block text-xs font-semibold text-text-primary"
                  >
                    Alasan Penolakan (wajib minimal 5 karakter)
                  </label>
                  <textarea
                    id="reject-note"
                    rows={3}
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Contoh: Nomor rekening tujuan tidak sesuai nama terverifikasi."
                    className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setRejectMode(false)}
                      disabled={processing}
                      className="cursor-pointer"
                    >
                      Kembali
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      loading={processing}
                      onClick={() => void handleRejectPayout(selectedWithdrawal.id)}
                      className="cursor-pointer"
                    >
                      Konfirmasi Tolak
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-surface-border">
                  <Button
                    type="button"
                    variant="danger"
                    size="md"
                    disabled={processing}
                    onClick={() => setRejectMode(true)}
                    className="cursor-pointer"
                  >
                    <X size={15} aria-hidden="true" />
                    Tolak Pencairan
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    loading={processing}
                    onClick={() => void handleApprovePayout(selectedWithdrawal.id)}
                    className="cursor-pointer"
                  >
                    <Check size={15} aria-hidden="true" />
                    Konfirmasi Sudah Transfer
                  </Button>
                </div>
              )
            ) : (
              <div className="p-3 rounded-btn bg-surface-bg text-center text-xs text-text-secondary border border-surface-border space-y-1">
                <p>
                  Permintaan penarikan ini sudah selesai diproses (
                  <strong>{selectedWithdrawal.status}</strong>).
                </p>
                {selectedWithdrawal.rejectNote && (
                  <p className="text-status-error">
                    Alasan: {selectedWithdrawal.rejectNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
