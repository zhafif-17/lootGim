"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Scale,
  Star,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  confirmOrderCompleted,
  escalateOrderClaim,
  getOrderClaims,
  openOrderClaim,
  resolveMediaUrl,
  submitOrderReview,
  type ClaimRecord,
} from "@/lib/api";

interface OrderActionsProps {
  invoiceNo: string;
  token: string;
  status: string;
  items: {
    id: number;
    productName: string;
    variantName: string;
    warrantyUntil: string | null;
    hasReview: boolean;
  }[];
  onStatusChanged: () => Promise<void>;
}

const CLAIM_STATUS_BADGE: Record<
  ClaimRecord["status"],
  { label: string; variant: "warning" | "info" | "success" | "error" }
> = {
  OPEN: { label: "Menunggu Penjual", variant: "warning" },
  RESPONDED: { label: "Direspons Penjual", variant: "info" },
  ESCALATED: { label: "Mediasi Admin", variant: "warning" },
  RESOLVED_BUYER: { label: "Disetujui (Refund)", variant: "success" },
  RESOLVED_SELLER: { label: "Ditolak (Dana ke Penjual)", variant: "error" },
};

export function OrderActions({
  invoiceNo,
  token,
  status,
  items,
  onStatusChanged,
}: OrderActionsProps) {
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);

  const reviewableItems = items.filter((i) => !i.hasReview);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState<number>(
    reviewableItems[0]?.id ?? items[0]?.id ?? 0,
  );
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [claimItemId, setClaimItemId] = useState<number>(items[0]?.id ?? 0);
  const [claimBody, setClaimBody] = useState("");
  const [claimFiles, setClaimFiles] = useState<File[]>([]);
  const [claimError, setClaimError] = useState("");
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [escalatingId, setEscalatingId] = useState<number | null>(null);

  const loadClaims = useCallback(async () => {
    if (!token) return;
    try {
      const list = await getOrderClaims(invoiceNo, token);
      setClaims(list);
    } catch {
      // Ignore silent load errors for initial claim list
    }
  }, [invoiceNo, token]);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const activeItemIds = new Set(
    claims
      .filter((c) => ["OPEN", "RESPONDED", "ESCALATED"].includes(c.status))
      .map((c) => c.orderItemId),
  );
  const nowMs = Date.now();
  const claimableItems = items.filter((item) => {
    if (activeItemIds.has(item.id)) return false;
    if (!item.warrantyUntil) return false;
    return new Date(item.warrantyUntil).getTime() >= nowMs;
  });

  const handleConfirmReceived = async () => {
    setConfirming(true);
    try {
      await confirmOrderCompleted(invoiceNo, token);
      await onStatusChanged();
      toast(
        "Pesanan dikonfirmasi selesai dan dana diteruskan ke penjual.",
        "success",
      );
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal mengonfirmasi pesanan diterima.",
        "error",
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewBody.trim().length < 5) {
      toast("Tuliskan ulasan minimal 5 karakter.", "warning");
      return;
    }

    const targetItemId = selectedOrderItemId || reviewableItems[0]?.id;
    if (!targetItemId) {
      toast("Semua item pada pesanan ini sudah diulas.", "info");
      return;
    }

    setSubmittingReview(true);
    try {
      await submitOrderReview(invoiceNo, token, {
        orderItemId: targetItemId,
        rating,
        body: reviewBody.trim(),
      });
      await onStatusChanged();
      toast("Ulasan berhasil dikirim. Terima kasih!", "success");
      setReviewOpen(false);
      setReviewBody("");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal mengirim ulasan.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 3) {
      setClaimError("Maksimal 3 file bukti yang dapat diunggah.");
      return;
    }
    for (const file of picked) {
      if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
        setClaimError("Format file bukti harus JPG, PNG, atau PDF.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setClaimError("Ukuran tiap file maksimal 5 MB.");
        return;
      }
    }
    setClaimError("");
    setClaimFiles(picked);
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimBody.trim().length < 20) {
      setClaimError("Penjelasan klaim minimal 20 karakter.");
      return;
    }

    const targetItemId = claimItemId || claimableItems[0]?.id;
    if (!targetItemId) {
      setClaimError("Tidak ada item yang memenuhi syarat klaim garansi.");
      return;
    }

    setSubmittingClaim(true);
    setClaimError("");
    try {
      await openOrderClaim(invoiceNo, token, {
        orderItemId: targetItemId,
        reason: claimBody.trim(),
        files: claimFiles,
      });
      await Promise.all([onStatusChanged(), loadClaims()]);
      toast(
        "Klaim garansi berhasil diajukan. Auto-release escrow dijeda sementara.",
        "success",
      );
      setClaimOpen(false);
      setClaimBody("");
      setClaimFiles([]);
    } catch (err: any) {
      setClaimError(err?.body?.message ?? "Gagal mengajukan klaim garansi.");
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleEscalate = async (claimId: number) => {
    setEscalatingId(claimId);
    try {
      await escalateOrderClaim(claimId, token);
      await loadClaims();
      toast("Klaim diteruskan ke tim admin untuk mediasi.", "info");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal meminta mediasi admin.", "error");
    } finally {
      setEscalatingId(null);
    }
  };

  const isDelivered = status === "DELIVERED";
  const isCompleted = status === "COMPLETED";

  return (
    <>
      <div className="flex flex-col gap-3">
        {isDelivered && (
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={confirming}
            onClick={handleConfirmReceived}
          >
            Pesanan Diterima (Lepas Dana ke Penjual)
          </Button>
        )}

        {isCompleted && reviewableItems.length > 0 && (
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={() => {
              setSelectedOrderItemId(reviewableItems[0].id);
              setReviewOpen(true);
            }}
          >
            Beri Ulasan Produk
          </Button>
        )}

        {isCompleted && reviewableItems.length === 0 && (
          <p className="text-xs text-center text-status-success font-medium">
            Semua produk pada pesanan ini sudah Anda ulas. Terima kasih!
          </p>
        )}

        {(isDelivered || isCompleted || status === "DISPUTED") &&
          claimableItems.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setClaimItemId(claimableItems[0].id);
                setClaimOpen(true);
              }}
              className="text-status-error hover:bg-red-50 hover:text-status-error"
            >
              Klaim Garansi / Ada Masalah?
            </Button>
          )}
      </div>

      {/* Existing claim threads */}
      {claims.length > 0 && (
        <div className="mt-4 pt-4 border-t border-surface-border space-y-3">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
            <AlertTriangle size={15} className="text-status-warning" aria-hidden="true" />
            Riwayat Klaim Garansi
          </h3>

          {claims.map((claim) => {
            const badge = CLAIM_STATUS_BADGE[claim.status];
            const canEscalate =
              claim.status === "OPEN" || claim.status === "RESPONDED";

            return (
              <div
                key={claim.id}
                className="rounded-btn border border-surface-border bg-surface-bg p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-text-primary">
                      {claim.productName} ({claim.variantName})
                    </p>
                    <p className="text-text-secondary">
                      Klaim #{claim.id} - Penjual: {claim.sellerName}
                    </p>
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>

                <div className="space-y-2">
                  {claim.messages.map((msg) => {
                    const roleLabel =
                      msg.senderRole === "BUYER"
                        ? "Pembeli"
                        : msg.senderRole === "SELLER"
                        ? "Penjual"
                        : "Admin";
                    const evidenceHref = msg.evidenceUrl
                      ? `${resolveMediaUrl(msg.evidenceUrl)}?token=${encodeURIComponent(token)}`
                      : null;

                    return (
                      <div
                        key={msg.id}
                        className="rounded-btn border border-surface-border bg-surface-card p-2.5 space-y-1"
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

                {claim.resolvedNote && (
                  <p className="text-text-primary font-medium">
                    Catatan keputusan: {claim.resolvedNote}
                  </p>
                )}

                {canEscalate && (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      loading={escalatingId === claim.id}
                      onClick={() => handleEscalate(claim.id)}
                    >
                      <Scale size={14} aria-hidden="true" />
                      Minta Mediasi Admin
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Beri Ulasan Produk"
      >
        <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4">
          {reviewableItems.length > 1 && (
            <div>
              <label
                htmlFor="review-item-select"
                className="text-sm font-medium text-text-primary mb-1 block"
              >
                Pilih Produk
              </label>
              <select
                id="review-item-select"
                value={selectedOrderItemId}
                onChange={(e) => setSelectedOrderItemId(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3 text-sm text-text-primary cursor-pointer"
              >
                {reviewableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.productName} ({item.variantName})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <span className="text-sm font-medium text-text-primary mb-1 block">
              Rating
            </span>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-1 text-status-warning focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
                  aria-label={`Beri bintang ${star}`}
                >
                  <Star
                    size={24}
                    className={
                      star <= rating
                        ? "fill-status-warning text-status-warning"
                        : "text-surface-border"
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="review-body"
              className="text-sm font-medium text-text-primary mb-1 block"
            >
              Ulasan Anda
            </label>
            <textarea
              id="review-body"
              rows={3}
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Ceritakan pengalamanmu menggunakan produk ini..."
              className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:border-brand-700 focus-visible:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 mt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReviewOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submittingReview}>
              Kirim Ulasan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Claim Modal */}
      <Modal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        title="Ajukan Klaim Garansi"
      >
        <form onSubmit={handleClaimSubmit} className="flex flex-col gap-4">
          <p className="text-xs text-text-secondary leading-relaxed">
            Jelaskan kendala produk atau kode secara rinci. Saat klaim dibuka,
            pencairan otomatis dana escrow dijeda sampai sengketa selesai.
          </p>

          {claimableItems.length > 1 && (
            <div>
              <label
                htmlFor="claim-item-select"
                className="text-sm font-medium text-text-primary mb-1 block"
              >
                Pilih Produk Bermasalah
              </label>
              <select
                id="claim-item-select"
                value={claimItemId}
                onChange={(e) => setClaimItemId(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3 text-sm text-text-primary cursor-pointer"
              >
                {claimableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.productName} ({item.variantName})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="claim-body"
              className="text-sm font-medium text-text-primary mb-1 block"
            >
              Alasan &amp; Kendala (minimal 20 karakter)
            </label>
            <textarea
              id="claim-body"
              rows={4}
              value={claimBody}
              onChange={(e) => {
                setClaimBody(e.target.value);
                if (claimError) setClaimError("");
              }}
              placeholder="Contoh: Kode lisensi muncul pesan sudah terpakai saat ditukarkan..."
              className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:border-brand-700 focus-visible:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="claim-files"
              className="text-sm font-medium text-text-primary mb-1 block"
            >
              Unggah Bukti (opsional, JPG/PNG/PDF, maks. 3 file x 5 MB)
            </label>
            <label
              htmlFor="claim-files"
              className="flex items-center gap-2 rounded-input border border-dashed border-surface-border bg-surface-bg px-3 py-2.5 text-xs text-text-secondary hover:border-brand-600 cursor-pointer"
            >
              <Upload size={15} aria-hidden="true" />
              <span>
                {claimFiles.length > 0
                  ? `${claimFiles.length} file dipilih: ${claimFiles
                      .map((f) => f.name)
                      .join(", ")}`
                  : "Pilih file tangkapan layar atau dokumen bukti..."}
              </span>
            </label>
            <input
              id="claim-files"
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
              onChange={handleFilePick}
              className="sr-only"
            />
          </div>

          {claimError && (
            <p role="alert" className="text-xs text-status-error">
              {claimError}
            </p>
          )}

          <div className="flex justify-end gap-2 mt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setClaimOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="danger" loading={submittingClaim}>
              Ajukan Klaim
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
