"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getAdminSellers,
  verifySellerByAdmin,
  blockSellerByAdmin,
  getSellerKtpImage,
  type AdminSellerItem,
} from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { Modal } from "@/components/ui/Modal";
import { ShieldCheck, Check, X, Eye, Ban, Search } from "lucide-react";

export default function AdminPenjualPage() {
  const { toast } = useToast();
  const [sellers, setSellers] = useState<AdminSellerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedSeller, setSelectedSeller] = useState<AdminSellerItem | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [ktpPreviewUrl, setKtpPreviewUrl] = useState<string | null>(null);
  const [ktpLoading, setKtpLoading] = useState(false);

  const loadSellers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await getAdminSellers({ search: q || undefined });
      setSellers(res.items);
    } catch (err: any) {
      toast(err.body?.message ?? "Gagal memuat daftar penjual.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSellers(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, loadSellers]);

  useEffect(() => {
    if (!selectedSeller) {
      setRejectNote("");
      if (ktpPreviewUrl) {
        URL.revokeObjectURL(ktpPreviewUrl);
        setKtpPreviewUrl(null);
      }
      return;
    }

    let active = true;
    setKtpLoading(true);
    getSellerKtpImage(selectedSeller.id)
      .then((res) => res.blob())
      .then((blob) => {
        if (!active) return;
        setKtpPreviewUrl(URL.createObjectURL(blob));
      })
      .catch(() => {
        if (!active) return;
        setKtpPreviewUrl(null);
      })
      .finally(() => {
        if (active) setKtpLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSeller]);

  const handleApprove = async (id: number) => {
    setActionLoading(true);
    try {
      await verifySellerByAdmin(id, "APPROVE");
      setSellers((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: "VERIFIED", verifiedBadge: true } : s
        )
      );
      setSelectedSeller(null);
      toast("Toko berhasil diverifikasi! Lencana Terverifikasi aktif.", "success");
    } catch (err: any) {
      toast(err.body?.message ?? "Gagal menyetujui verifikasi.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (id: number) => {
    const note = rejectNote.trim();
    if (note.length < 10) {
      toast("Catatan penolakan minimal 10 karakter.", "warning");
      return;
    }
    setActionLoading(true);
    try {
      await verifySellerByAdmin(id, "REJECT", note);
      setSellers((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, status: "REJECTED", verifiedBadge: false, rejectNote: note }
            : s
        )
      );
      setSelectedSeller(null);
      toast("Pengajuan verifikasi toko ditolak.", "warning");
    } catch (err: any) {
      toast(err.body?.message ?? "Gagal menolak verifikasi.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlock = async (id: number) => {
    setActionLoading(true);
    try {
      await blockSellerByAdmin(id);
      setSellers((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: "BLOCKED", verifiedBadge: false } : s
        )
      );
      toast("Akun toko telah diblokir dari platform.", "error");
    } catch (err: any) {
      toast(err.body?.message ?? "Gagal memblokir toko.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = sellers;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Manajemen & Verifikasi Penjual
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Tinjau berkas identitas KTP & buku rekening penjual sebelum mengaktifkan fitur pencairan.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama toko / kota..."
            className="w-full rounded-btn border border-surface-border bg-surface-card px-3.5 py-2 pl-9 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-700"
          />
          <Search size={14} className="absolute left-3 top-2.5 text-text-secondary" />
        </div>
      </div>

      {loading ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-8 text-center text-sm text-text-secondary">
          Memuat daftar penjual...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-8 text-center text-sm text-text-secondary">
          {search
            ? <>Tidak ada toko yang cocok dengan pencarian &ldquo;{search}&rdquo;.</>
            : "Belum ada penjual terdaftar."}
        </div>
      ) : (
        <>
          {/* Mobile card list (< md) */}
          <ul className="space-y-3 md:hidden" role="list" aria-label="Daftar penjual">
            {filtered.map((s) => {
              const isVerified = s.status === "VERIFIED";
              const isPending = s.status === "PENDING";
              const isBlocked = s.status === "BLOCKED";

              return (
                <li
                  key={s.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary">{s.storeName}</p>
                      <p className="text-xs text-text-secondary">{s.user.name} &bull; {s.user.email}</p>
                    </div>
                    <Badge
                      variant={isVerified ? "success" : isPending ? "warning" : "error"}
                      className="shrink-0"
                    >
                      {s.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="min-w-0">
                      <span className="block text-[11px] text-text-secondary">Rekening</span>
                      <p className="font-mono font-medium text-text-primary truncate">
                        {s.bankName || "-"} - {s.bankAccountNumber || "-"}
                      </p>
                      <p className="text-text-secondary text-[11px] truncate">
                        a.n. {s.bankAccountName || "-"}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-text-secondary">Produk</span>
                      <p className="font-semibold text-text-primary">
                        {s._count.products} produk
                      </p>
                      <p className="text-text-secondary text-[11px]">
                        {s.verifyMethod || "Belum verifikasi"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-surface-border pt-3">
                    {!isBlocked && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleBlock(s.id)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-btn border border-status-error/30 px-3 text-xs font-medium text-status-error hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Ban size={13} aria-hidden="true" />
                        Blokir
                      </button>
                    )}
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setSelectedSeller(s)}
                    >
                      <Eye size={14} aria-hidden="true" />
                      Tinjau KTP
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
                    <th className="py-3 px-4">Nama Toko &amp; Pemilik</th>
                    <th className="py-3 px-4">Rekening Terdaftar</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">Produk &amp; Metode</th>
                    <th className="py-3 px-4 text-center">Status Toko</th>
                    <th className="py-3 px-4 text-right">Tindakan Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {filtered.map((s) => {
                    const isVerified = s.status === "VERIFIED";
                    const isPending = s.status === "PENDING";
                    const isBlocked = s.status === "BLOCKED";

                    return (
                      <tr key={s.id} className="hover:bg-surface-bg/40 text-xs">
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-text-primary block text-sm">
                            {s.storeName}
                          </span>
                          <span className="text-text-secondary">{s.user.name} &bull; {s.user.email}</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                          <span className="text-text-primary block font-medium">
                            {s.bankName || "-"} - {s.bankAccountNumber || "-"}
                          </span>
                          <span className="text-text-secondary text-[11px]">a.n. {s.bankAccountName || "-"}</span>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className="font-bold text-text-primary block">
                            {s._count.products} produk
                          </span>
                          <span className="text-text-secondary text-[11px]">
                            {s.verifyMethod || "Belum verifikasi"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <Badge
                            variant={
                              isVerified ? "success" : isPending ? "warning" : "error"
                            }
                          >
                            {s.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedSeller(s)}
                          >
                            <Eye size={13} />
                            Tinjau KTP
                          </Button>
                          {!isBlocked && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleBlock(s.id)}
                              className="inline-flex items-center gap-1 text-xs text-status-error hover:underline p-1 cursor-pointer disabled:opacity-50"
                            >
                              <Ban size={13} />
                              Blokir
                            </button>
                          )}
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

      {/* Review Modal */}
      {selectedSeller && (
        <Modal
          open={!!selectedSeller}
          onClose={() => setSelectedSeller(null)}
          title={`Verifikasi Toko: ${selectedSeller.storeName}`}
        >
          <div className="space-y-4">
            <div className="p-3 rounded-btn bg-surface-bg border border-surface-border text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-secondary">Nama Toko:</span>
                <span className="font-semibold text-text-primary">{selectedSeller.storeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Pemilik:</span>
                <span className="font-semibold text-text-primary">{selectedSeller.user.name} ({selectedSeller.user.email})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Nama Rekening:</span>
                <span className="font-semibold text-text-primary">{selectedSeller.bankAccountName || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Nomor Rekening:</span>
                <span className="font-mono text-text-primary">
                  {selectedSeller.bankName || "-"} - {selectedSeller.bankAccountNumber || "-"}
                </span>
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block mb-1">
                Foto Dokumen KTP
              </span>
              {ktpLoading ? (
                <div className="aspect-[16/9] w-full rounded-btn border border-surface-border bg-surface-bg flex items-center justify-center text-xs text-text-secondary">
                  Memuat foto KTP...
                </div>
              ) : ktpPreviewUrl ? (
                <div className="overflow-hidden rounded-btn border border-surface-border bg-surface-bg">
                  <img
                    src={ktpPreviewUrl}
                    alt={`KTP ${selectedSeller.storeName}`}
                    width={480}
                    height={270}
                    className="aspect-[16/9] w-full object-contain bg-surface-bg"
                  />
                </div>
              ) : (
                <div className="aspect-[16/9] w-full rounded-btn border border-surface-border bg-surface-bg flex flex-col items-center justify-center text-text-secondary p-4 text-center">
                  <ShieldCheck size={32} className="text-brand-700 mb-2 opacity-50" />
                  <span className="text-xs font-medium text-text-primary">
                    Dokumen KTP belum diunggah
                  </span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reject-note" className="text-xs font-medium text-text-primary block mb-1">
                Catatan Penolakan (wajib minimal 10 karakter jika menolak)
              </label>
              <input
                id="reject-note"
                type="text"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Contoh: Foto KTP buram atau tidak terbaca"
                className="w-full rounded-btn border border-surface-border bg-surface-card px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-700"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
              <Button
                variant="danger"
                size="md"
                loading={actionLoading}
                onClick={() => handleReject(selectedSeller.id)}
              >
                <X size={15} />
                Tolak Verifikasi
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={actionLoading}
                onClick={() => handleApprove(selectedSeller.id)}
              >
                <Check size={15} />
                Setujui & Verifikasi
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

