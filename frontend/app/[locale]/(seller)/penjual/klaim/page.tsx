"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  approveSellerClaim,
  getSellerClaims,
  resolveMediaUrl,
  respondSellerClaim,
  type ClaimRecord,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const STATUS_BADGE: Record<
  ClaimRecord["status"],
  { label: string; variant: "warning" | "info" | "success" | "error" }
> = {
  OPEN: { label: "Menunggu Respons", variant: "warning" },
  RESPONDED: { label: "Sudah Direspons", variant: "info" },
  ESCALATED: { label: "Mediasi Admin", variant: "warning" },
  RESOLVED_BUYER: { label: "Refund Pembeli", variant: "error" },
  RESOLVED_SELLER: { label: "Selesai (Untuk Penjual)", variant: "success" },
};

export default function KlaimPenjualPage() {
  const { toast } = useToast();
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [replyByClaim, setReplyByClaim] = useState<Record<number, string>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [approvingId, setApprovingId] = useState<number | null>(null);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getSellerClaims();
      setClaims(data);
    } catch (err: any) {
      setErrorMsg(err?.body?.message ?? "Gagal memuat daftar klaim garansi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const handleRespond = async (claimId: number) => {
    const body = (replyByClaim[claimId] ?? "").trim();
    if (body.length < 5) {
      toast("Tanggapan minimal 5 karakter.", "warning");
      return;
    }

    setSubmittingId(claimId);
    try {
      await respondSellerClaim(claimId, body);
      setReplyByClaim((prev) => ({ ...prev, [claimId]: "" }));
      await loadClaims();
      toast("Tanggapan klaim berhasil dikirim ke pembeli.", "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal mengirim tanggapan.", "error");
    } finally {
      setSubmittingId(null);
    }
  };

  const handleApprove = async (claimId: number) => {
    setApprovingId(claimId);
    try {
      await approveSellerClaim(claimId);
      await loadClaims();
      toast(
        "Klaim disetujui. Refund diproses untuk pembeli dan saldo escrow disesuaikan.",
        "info",
      );
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menyetujui klaim.", "error");
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Klaim Garansi Pembeli
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Tanggapi keluhan pembeli atau setujui klaim garansi jika kendala valid.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={loadClaims}>
          <RefreshCw size={14} aria-hidden="true" />
          Muat Ulang
        </Button>
      </div>

      {loading && (
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-3"
        >
          <div className="h-6 w-48 rounded bg-surface-bg animate-pulse" />
          <div className="h-24 rounded bg-surface-bg animate-pulse" />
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
          <Button type="button" variant="secondary" size="sm" onClick={loadClaims}>
            Coba Lagi
          </Button>
        </div>
      )}

      {!loading && !errorMsg && claims.length === 0 && (
        <div className="rounded-card border border-surface-border bg-surface-card p-10 text-center space-y-2">
          <CheckCircle2
            size={28}
            className="mx-auto text-status-success"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">
            Belum ada klaim garansi masuk
          </p>
          <p className="text-xs text-text-secondary">
            Semua pesanan toko Anda berjalan lancar tanpa sengketa.
          </p>
        </div>
      )}

      {!loading && !errorMsg && claims.length > 0 && (
        <div className="space-y-4">
          {claims.map((claim) => {
            const badge = STATUS_BADGE[claim.status];
            const canRespond =
              claim.status === "OPEN" || claim.status === "RESPONDED";
            const canApprove = ["OPEN", "RESPONDED", "ESCALATED"].includes(
              claim.status,
            );

            return (
              <div
                key={claim.id}
                className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand-700 block">
                      {claim.invoiceNo}
                    </span>
                    <span className="text-sm font-semibold text-text-primary mt-0.5 block">
                      {claim.productName} ({claim.variantName}) x{claim.qty}
                    </span>
                    <span className="text-xs text-text-secondary">
                      Diajukan oleh:{" "}
                      <strong className="text-text-primary font-medium">
                        {claim.buyerName}
                      </strong>{" "}
                      - Nilai item: {formatRupiah(claim.lineTotal)}
                    </span>
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>

                <div className="space-y-2">
                  {claim.messages.map((msg) => {
                    const roleLabel =
                      msg.senderRole === "BUYER"
                        ? "Pembeli"
                        : msg.senderRole === "SELLER"
                        ? "Anda (Penjual)"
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
                            Lihat Bukti Lampiran
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>

                {canRespond && (
                  <div className="space-y-2 pt-2 border-t border-surface-border">
                    <label
                      htmlFor={`seller-reply-${claim.id}`}
                      className="text-xs font-semibold text-text-primary block"
                    >
                      Kirim Tanggapan / Kode Pengganti
                    </label>
                    <textarea
                      id={`seller-reply-${claim.id}`}
                      rows={3}
                      value={replyByClaim[claim.id] ?? ""}
                      onChange={(e) =>
                        setReplyByClaim((prev) => ({
                          ...prev,
                          [claim.id]: e.target.value,
                        }))
                      }
                      placeholder="Tuliskan penjelasan atau kode pengganti untuk pembeli..."
                      className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:border-brand-700 focus-visible:outline-none"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  {canApprove && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      loading={approvingId === claim.id}
                      onClick={() => handleApprove(claim.id)}
                    >
                      Setujui Klaim &amp; Refund Pembeli
                    </Button>
                  )}
                  {canRespond && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      loading={submittingId === claim.id}
                      onClick={() => handleRespond(claim.id)}
                    >
                      <MessageSquare size={14} aria-hidden="true" />
                      Kirim Tanggapan
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
