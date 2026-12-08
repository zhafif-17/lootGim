"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  FileText,
  RefreshCw,
  RotateCcw,
  Store,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  decideAdminClaim,
  getAdminClaims,
  resolveMediaUrl,
  type ClaimRecord,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const STATUS_BADGE: Record<
  ClaimRecord["status"],
  { label: string; variant: "warning" | "info" | "success" | "error" }
> = {
  OPEN: { label: "Menunggu Penjual", variant: "warning" },
  RESPONDED: { label: "Direspons Penjual", variant: "info" },
  ESCALATED: { label: "Perlu Mediasi", variant: "warning" },
  RESOLVED_BUYER: { label: "Refund Pembeli", variant: "error" },
  RESOLVED_SELLER: { label: "Untuk Penjual", variant: "success" },
};

const FILTER_TABS: { value: string; label: string }[] = [
  { value: "", label: "Semua" },
  { value: "ESCALATED", label: "Perlu Mediasi" },
  { value: "OPEN", label: "Terbuka" },
  { value: "RESOLVED_BUYER", label: "Refund" },
  { value: "RESOLVED_SELLER", label: "Selesai (Penjual)" },
];

export default function AdminSengketaPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("");
  const [disputes, setDisputes] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCase, setSelectedCase] = useState<ClaimRecord | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [deciding, setDeciding] = useState(false);

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getAdminClaims(statusFilter || undefined);
      setDisputes(data);
    } catch (err: any) {
      setErrorMsg(err?.body?.message ?? "Gagal memuat daftar sengketa klaim.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  const handleDecide = async (
    claimId: number,
    decision: "RESOLVED_BUYER" | "RESOLVED_SELLER",
  ) => {
    setDeciding(true);
    try {
      await decideAdminClaim(
        claimId,
        decision,
        decisionNote.trim() || undefined,
      );
      setSelectedCase(null);
      setDecisionNote("");
      await loadDisputes();
      toast(
        decision === "RESOLVED_BUYER"
          ? "Keputusan admin: Refund Midtrans diproses dan saldo penjual dipotong."
          : "Keputusan admin: Klaim ditolak dan status pesanan dikembalikan.",
        decision === "RESOLVED_BUYER" ? "success" : "info",
      );
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menyimpan keputusan mediasi.", "error");
    } finally {
      setDeciding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Pusat Resolusi Sengketa Garansi
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Tinjau bukti klaim pembeli dan tanggapan penjual untuk memutus refund atau mengembalikan status pesanan.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={loadDisputes}>
          <RefreshCw size={14} aria-hidden="true" />
          Muat Ulang
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value || "all"}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`min-h-[40px] rounded-btn px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              statusFilter === tab.value
                ? "bg-brand-700 text-white border-brand-700"
                : "bg-surface-card text-text-secondary border-surface-border hover:bg-surface-bg"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-3"
        >
          <div className="h-8 w-56 rounded bg-surface-bg animate-pulse" />
          <div className="h-32 rounded bg-surface-bg animate-pulse" />
        </div>
      )}

      {!loading && errorMsg && (
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/70 p-6 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm text-status-error">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={loadDisputes}>
            Coba Lagi
          </Button>
        </div>
      )}

      {!loading && !errorMsg && disputes.length === 0 && (
        <div className="rounded-card border border-surface-border bg-surface-card p-10 text-center space-y-1">
          <p className="text-sm font-semibold text-text-primary">
            Tidak ada klaim sengketa pada filter ini
          </p>
          <p className="text-xs text-text-secondary">
            Pilih filter lain atau muat ulang halaman.
          </p>
        </div>
      )}

      {/* Mobile card list (< md) */}
      {!loading && !errorMsg && disputes.length > 0 && (
        <>
          <ul
            className="space-y-3 md:hidden"
            role="list"
            aria-label="Daftar sengketa garansi"
          >
            {disputes.map((d) => {
              const badge = STATUS_BADGE[d.status];
              return (
                <li
                  key={d.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-brand-700">
                        {d.invoiceNo}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-text-primary leading-snug">
                        {d.productName}
                      </p>
                    </div>
                    <Badge variant={badge.variant} className="shrink-0">
                      {badge.label}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-1.5">
                      <User
                        size={13}
                        className="text-text-secondary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-text-primary">
                        Pembeli: <strong>{d.buyerName}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Store
                        size={13}
                        className="text-text-secondary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-text-secondary">
                        Toko: <strong>{d.sellerName}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-surface-border pt-3">
                    <div>
                      <span className="block text-[11px] text-text-secondary">
                        Nilai Item
                      </span>
                      <span className="text-sm font-bold text-brand-700 tabular-nums">
                        {formatRupiah(d.lineTotal)}
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        setSelectedCase(d);
                        setDecisionNote("");
                      }}
                    >
                      <Eye size={14} aria-hidden="true" />
                      Tinjau Kasus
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
                    <th className="py-3 px-4">Invoice &amp; Produk</th>
                    <th className="py-3 px-4">Pihak Bersengketa</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      Nilai Item
                    </th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">
                      Status Sengketa
                    </th>
                    <th className="py-3 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {disputes.map((d) => {
                    const badge = STATUS_BADGE[d.status];
                    return (
                      <tr key={d.id} className="hover:bg-surface-bg/40 text-xs">
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-xs font-bold text-brand-700 block whitespace-nowrap">
                            {d.invoiceNo}
                          </span>
                          <span className="font-medium text-text-primary text-sm mt-0.5 block">
                            {d.productName} ({d.variantName})
                          </span>
                        </td>
                        <td className="py-3.5 px-4 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <User
                              size={13}
                              className="text-text-secondary"
                              aria-hidden="true"
                            />
                            <span className="text-text-primary">
                              Pembeli: <strong>{d.buyerName}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Store
                              size={13}
                              className="text-text-secondary"
                              aria-hidden="true"
                            />
                            <span className="text-text-secondary">
                              Toko: <strong>{d.sellerName}</strong>
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-brand-700 tabular-nums whitespace-nowrap">
                          {formatRupiah(d.lineTotal)}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSelectedCase(d);
                              setDecisionNote("");
                            }}
                          >
                            <Eye size={13} aria-hidden="true" />
                            Tinjau Kasus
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

      {/* Case Details Modal */}
      {selectedCase && (
        <Modal
          open={!!selectedCase}
          onClose={() => setSelectedCase(null)}
          title={`Sengketa #${selectedCase.id} - ${selectedCase.invoiceNo}`}
        >
          <div className="space-y-4">
            <div className="p-3 rounded-btn bg-surface-bg border border-surface-border text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-secondary">Produk:</span>
                <span className="font-semibold text-text-primary">
                  {selectedCase.productName} ({selectedCase.variantName})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Nilai Item / Hak Penjual:</span>
                <span className="font-bold text-brand-700">
                  {formatRupiah(selectedCase.lineTotal)} /{" "}
                  {formatRupiah(selectedCase.sellerEarning)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Pembeli:</span>
                <span className="font-medium text-text-primary">
                  {selectedCase.buyerName} ({selectedCase.buyerEmail})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Penjual:</span>
                <span className="font-medium text-text-primary">
                  {selectedCase.sellerName}
                </span>
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {selectedCase.messages.map((msg) => {
                const roleLabel =
                  msg.senderRole === "BUYER"
                    ? "Pembeli"
                    : msg.senderRole === "SELLER"
                    ? "Penjual"
                    : "Admin";
                const evidenceHref = resolveMediaUrl(msg.evidenceUrl);

                return (
                  <div
                    key={msg.id}
                    className="p-3 rounded-btn bg-surface-bg border border-surface-border text-xs space-y-1"
                  >
                    <span className="font-semibold text-text-primary block">
                      {roleLabel}
                    </span>
                    <p className="text-text-secondary leading-relaxed">
                      {msg.body}
                    </p>
                    {evidenceHref && (
                      <a
                        href={evidenceHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-brand-700 font-medium hover:underline cursor-pointer"
                      >
                        <FileText size={12} aria-hidden="true" />
                        Buka Bukti Lampiran
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            {["OPEN", "RESPONDED", "ESCALATED"].includes(
              selectedCase.status,
            ) ? (
              <div className="space-y-3 pt-3 border-t border-surface-border">
                <div>
                  <label
                    htmlFor="admin-decision-note"
                    className="text-xs font-semibold text-text-primary mb-1 block"
                  >
                    Catatan Putusan Admin (opsional)
                  </label>
                  <input
                    id="admin-decision-note"
                    type="text"
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Contoh: Kode terbukti invalid berdasarkan lampiran bukti."
                    className="w-full min-h-[40px] rounded-input border border-surface-border bg-surface-card px-3 text-xs text-text-primary focus-visible:border-brand-700 focus-visible:outline-none"
                  />
                </div>
                <div className="flex flex-col sm:flex-row justify-end gap-2">
                  <Button
                    variant="danger"
                    size="md"
                    loading={deciding}
                    onClick={() =>
                      handleDecide(selectedCase.id, "RESOLVED_BUYER")
                    }
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    Putus untuk Pembeli (Refund)
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    loading={deciding}
                    onClick={() =>
                      handleDecide(selectedCase.id, "RESOLVED_SELLER")
                    }
                  >
                    <Check size={15} aria-hidden="true" />
                    Putus untuk Penjual
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-btn bg-surface-bg text-center text-xs text-text-secondary border border-surface-border">
                Kasus ini telah diputus ({selectedCase.status})
                {selectedCase.resolvedNote
                  ? `: ${selectedCase.resolvedNote}`
                  : "."}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
