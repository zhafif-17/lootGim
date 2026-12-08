"use client";

import { useState } from "react";
import { DUMMY_PRODUCTS, type DummyProduct } from "@/lib/dummy-data";
import { formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { Modal } from "@/components/ui/Modal";
import { Check, X, Eye, ShieldAlert, Store, AlertTriangle } from "lucide-react";

export default function AdminModerasiPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<DummyProduct[]>(DUMMY_PRODUCTS);
  const [selectedProduct, setSelectedProduct] = useState<DummyProduct | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectModalOpen, setRejectModalOpen] = useState(false);

  const handleApprove = (id: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "ACTIVE" } : p))
    );
    setSelectedProduct(null);
    toast("Produk disetujui dan kini tayang di katalog publik!", "success");
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast("Masukkan alasan penolakan produk.", "warning");
      return;
    }
    if (!selectedProduct) return;

    setProducts((prev) =>
      prev.map((p) => (p.id === selectedProduct.id ? { ...p, status: "REJECTED" } : p))
    );
    toast(`Produk ditolak dengan alasan: "${rejectReason}".`, "error");
    setRejectModalOpen(false);
    setSelectedProduct(null);
    setRejectReason("");
  };

  const handleHide = (id: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "HIDDEN" } : p))
    );
    toast("Produk disembunyikan sementara dari pencarian katalog.", "info");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Moderasi & Kepatuhan Produk Digital
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Pastikan semua produk yang dijual bebas dari barang ilegal, crackware berbahaya, atau deskripsi penipuan.
        </p>
      </div>

      {/* Mobile card list (< md) */}
      <ul className="space-y-3 md:hidden" role="list" aria-label="Daftar produk moderasi">
        {products.map((p) => {
          const lowest = Math.min(...p.variants.map((v) => v.price));
          const highest = Math.max(...p.variants.map((v) => v.price));

          return (
            <li
              key={p.id}
              className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
            >
              <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary leading-snug">
                    {p.name}
                  </p>
                  <p className="mt-0.5 text-xs text-text-secondary flex items-center gap-1">
                    <Store size={12} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{p.sellerName}</span>
                  </p>
                </div>
                <Badge
                  variant={
                    p.status === "ACTIVE"
                      ? "success"
                      : p.status === "REJECTED"
                      ? "error"
                      : "neutral"
                  }
                  className="shrink-0"
                >
                  {p.status}
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="block text-[11px] text-text-secondary">Kategori</span>
                  <span className="font-medium text-text-primary">{p.categoryName}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[11px] text-text-secondary">Rentang Harga</span>
                  <span className="font-bold text-brand-700 tabular-nums">
                    {formatRupiah(lowest)} {lowest !== highest && `- ${formatRupiah(highest)}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-surface-border pt-3">
                {p.status === "ACTIVE" ? (
                  <button
                    type="button"
                    onClick={() => handleHide(p.id)}
                    className="inline-flex min-h-[44px] items-center rounded-btn border border-surface-border px-3 text-xs font-medium text-status-warning hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApprove(p.id)}
                    className="inline-flex min-h-[44px] items-center rounded-btn border border-surface-border px-3 text-xs font-medium text-status-success hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    Aktifkan
                  </button>
                )}
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setSelectedProduct(p)}
                >
                  <Eye size={14} aria-hidden="true" />
                  Tinjau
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
                <th className="py-3 px-4">Nama Produk &amp; Toko</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 whitespace-nowrap">Rentang Harga</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Aksi Moderasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {products.map((p) => {
                const lowest = Math.min(...p.variants.map((v) => v.price));
                const highest = Math.max(...p.variants.map((v) => v.price));

                return (
                  <tr key={p.id} className="hover:bg-surface-bg/40 text-xs">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-text-primary text-sm block">
                        {p.name}
                      </span>
                      <span className="text-text-secondary flex items-center gap-1 mt-0.5">
                        <Store size={12} />
                        {p.sellerName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                      {p.categoryName}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-brand-700 tabular-nums whitespace-nowrap">
                      {formatRupiah(lowest)} {lowest !== highest && `- ${formatRupiah(highest)}`}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <Badge
                        variant={
                          p.status === "ACTIVE"
                            ? "success"
                            : p.status === "REJECTED"
                            ? "error"
                            : "neutral"
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedProduct(p)}
                      >
                        <Eye size={13} />
                        Tinjau
                      </Button>
                      {p.status === "ACTIVE" ? (
                        <button
                          type="button"
                          onClick={() => handleHide(p.id)}
                          className="inline-flex items-center gap-1 text-xs text-status-warning hover:underline cursor-pointer"
                        >
                          Sembunyikan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApprove(p.id)}
                          className="inline-flex items-center gap-1 text-xs text-status-success hover:underline cursor-pointer"
                        >
                          Aktifkan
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

      {/* Review Modal */}
      {selectedProduct && (
        <Modal
          open={!!selectedProduct && !rejectModalOpen}
          onClose={() => setSelectedProduct(null)}
          title={`Detail Produk: ${selectedProduct.name}`}
        >
          <div className="space-y-4">
            <div className="p-3 rounded-btn bg-surface-bg border border-surface-border text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-secondary">Penjual:</span>
                <span className="font-semibold text-text-primary">{selectedProduct.sellerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Catalog Key:</span>
                <span className="font-mono text-text-primary">{selectedProduct.catalogKey}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Garansi:</span>
                <span className="font-medium text-text-primary">{selectedProduct.warrantyDays} Hari</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Komisi Affiliate:</span>
                <span className="font-medium text-text-primary">{selectedProduct.affiliateCommissionPercent}%</span>
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block mb-1">
                Deskripsi Produk
              </span>
              <p className="text-xs text-text-primary p-3 rounded-btn bg-surface-bg border border-surface-border leading-relaxed whitespace-pre-wrap">
                {selectedProduct.description}
              </p>
            </div>

            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block mb-1">
                Daftar Varian
              </span>
              <div className="space-y-1.5">
                {selectedProduct.variants.map((v) => (
                  <div
                    key={v.id}
                    className="flex justify-between text-xs p-2 rounded-btn bg-surface-bg border border-surface-border"
                  >
                    <span className="text-text-primary font-medium">{v.name}</span>
                    <span className="font-bold text-brand-700">{formatRupiah(v.price)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-surface-border">
              <Button
                variant="danger"
                size="md"
                onClick={() => setRejectModalOpen(true)}
              >
                <X size={15} />
                Tolak Produk
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => handleApprove(selectedProduct.id)}
              >
                <Check size={15} />
                Setujui Produk
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reject Reason Modal */}
      {rejectModalOpen && (
        <Modal
          open={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title="Tolak Produk Digital"
        >
          <div className="space-y-4">
            <p className="text-xs text-text-secondary leading-relaxed">
              Tuliskan alasan penolakan secara spesifik agar penjual dapat memperbaiki data produknya.
            </p>

            <div>
              <label className="text-xs font-semibold text-text-primary mb-1 block">
                Alasan Penolakan
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Deskripsi melanggar hak cipta software, harga tidak wajar..."
                className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-xs text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-surface-border">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setRejectModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleReject}
              >
                Konfirmasi Penolakan
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

