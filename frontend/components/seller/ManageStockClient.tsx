"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Link } from "@/i18n/navigation";
import {
  deleteSellerStockItem,
  getSellerProduct,
  getSellerVariantStockItems,
  uploadSellerProductStock,
  uploadSellerVariantStockTxt,
  type SellerProductItem,
  type SellerStockItemRow,
} from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  ArrowLeft,
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface ManageStockClientProps {
  productId: number;
}

const STOCK_STATUS_BADGE: Record<
  SellerStockItemRow["status"],
  { label: string; variant: "success" | "warning" | "neutral" }
> = {
  AVAILABLE: { label: "Tersedia", variant: "success" },
  RESERVED: { label: "Dipesan", variant: "warning" },
  SOLD: { label: "Terjual", variant: "neutral" },
};

export function ManageStockClient({ productId }: ManageStockClientProps) {
  const { toast } = useToast();
  const [product, setProduct] = useState<SellerProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedVariantId, setSelectedVariantId] = useState<number>(0);
  const [rawTextCodes, setRawTextCodes] = useState("");
  const [selectedTxtFile, setSelectedTxtFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    received: number;
    emptySkipped: number;
    added: number;
    duplicatesSkipped: number;
    availableStockCount: number;
  } | null>(null);

  const [stockItems, setStockItems] = useState<SellerStockItemRow[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadStockItems = useCallback(async (variantId: number) => {
    if (!variantId) return;
    setLoadingItems(true);
    try {
      const res = await getSellerVariantStockItems(variantId);
      setStockItems(res.items);
    } catch {
      setStockItems([]);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  const loadProduct = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const prod = await getSellerProduct(productId);
      setProduct(prod);
      if (prod.variants.length > 0) {
        const nextVariantId = prod.variants.some((v) => v.id === selectedVariantId)
          ? selectedVariantId
          : prod.variants[0].id;
        setSelectedVariantId(nextVariantId);
        await loadStockItems(nextVariantId);
      }
    } catch (err: any) {
      setErrorMsg(err?.body?.message ?? "Gagal memuat data stok produk.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    if (selectedVariantId) {
      loadStockItems(selectedVariantId);
    }
  }, [selectedVariantId, loadStockItems]);

  const selectedVariant = product?.variants.find(
    (v) => v.id === selectedVariantId
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".txt")) {
      toast("Berkas stok wajib berformat teks biasa (.txt).", "warning");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Ukuran berkas maksimal 5 MB.", "warning");
      return;
    }

    setSelectedTxtFile(file);
    setUploadResult(null);
    toast(`Berkas ${file.name} siap diunggah.`, "success");
    e.target.value = "";
  };

  const handleUploadTxtFile = async () => {
    if (!selectedVariantId || !selectedTxtFile) return;
    setIsUploading(true);
    try {
      const res = await uploadSellerVariantStockTxt(
        selectedVariantId,
        selectedTxtFile
      );
      setUploadResult({
        received: res.received,
        emptySkipped: res.emptySkipped,
        added: res.added,
        duplicatesSkipped: res.duplicatesSkipped,
        availableStockCount: res.availableStockCount,
      });
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              variants: prev.variants.map((v) =>
                v.id === selectedVariantId
                  ? { ...v, _count: { stock: res.availableStockCount } }
                  : v
              ),
            }
          : prev
      );
      setSelectedTxtFile(null);
      await loadStockItems(selectedVariantId);
      toast(res.message, res.added > 0 ? "success" : "warning");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal mengunggah berkas stok .txt.", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariantId) {
      toast("Pilih varian produk terlebih dahulu.", "warning");
      return;
    }

    const codes = rawTextCodes.split(/\r?\n/);
    if (!codes.some((l) => l.trim().length > 0)) {
      toast("Masukkan minimal 1 kode digital terlebih dahulu.", "warning");
      return;
    }

    setIsUploading(true);
    try {
      const res = await uploadSellerProductStock({
        variantId: selectedVariantId,
        codes,
      });

      setUploadResult({
        received: res.received,
        emptySkipped: res.emptySkipped,
        added: res.added,
        duplicatesSkipped: res.duplicatesSkipped,
        availableStockCount: res.availableStockCount,
      });

      setProduct((prev) =>
        prev
          ? {
              ...prev,
              variants: prev.variants.map((v) =>
                v.id === selectedVariantId
                  ? { ...v, _count: { stock: res.availableStockCount } }
                  : v
              ),
            }
          : prev
      );

      await loadStockItems(selectedVariantId);
      toast(res.message, res.added > 0 ? "success" : "warning");
      if (res.added > 0) {
        setRawTextCodes("");
      }
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal mengunggah kode stok ke server.",
        "error"
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteStock = async (stockId: number) => {
    setDeletingId(stockId);
    try {
      await deleteSellerStockItem(stockId);
      setStockItems((prev) => prev.filter((item) => item.id !== stockId));
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              variants: prev.variants.map((v) =>
                v.id === selectedVariantId
                  ? {
                      ...v,
                      _count: { stock: Math.max(0, (v._count?.stock ?? 1) - 1) },
                    }
                  : v
              ),
            }
          : prev
      );
      toast("Item stok tersedia berhasil dihapus.", "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menghapus item stok.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-screen-md mx-auto space-y-6">
      <Link
        href="/penjual/produk"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 cursor-pointer"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Daftar Produk
      </Link>

      {loading && (
        <div
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-4"
          aria-busy="true"
        >
          <p className="text-sm text-text-secondary">
            Memuat data varian dan stok produk...
          </p>
          <div className="h-12 rounded-btn bg-surface-bg animate-pulse" />
          <div className="h-44 rounded-btn bg-surface-bg animate-pulse" />
        </div>
      )}

      {!loading && errorMsg && (
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/60 p-6 text-center space-y-3"
        >
          <AlertCircle
            size={28}
            className="text-status-error mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">{errorMsg}</p>
          <Button type="button" variant="secondary" onClick={loadProduct}>
            <RefreshCw size={15} aria-hidden="true" />
            Muat Ulang
          </Button>
        </div>
      )}

      {!loading && !errorMsg && product && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-text-primary">
                Kelola Stok Digital: {product.name}
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Semua kode dienkripsi AES-256-GCM sebelum disimpan dan dikirim otomatis ke pembeli.
              </p>
            </div>
            <Link
              href={`/penjual/produk/${product.id}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-btn border border-surface-border bg-surface-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-bg transition-colors w-fit cursor-pointer"
            >
              Edit &amp; Tayangkan Produk
            </Link>
          </div>

          {/* Variant Selector */}
          <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card">
            <span className="text-xs font-semibold text-text-secondary block mb-2">
              Pilih Varian Produk
            </span>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const isSelected = v.id === selectedVariantId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setUploadResult(null);
                    }}
                    className={`min-h-[44px] rounded-btn border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? "border-brand-700 bg-brand-50 text-brand-700"
                        : "border-surface-border bg-surface-card text-text-primary hover:bg-surface-bg"
                    }`}
                  >
                    <span>{v.name}</span>
                    <span className="ml-2 font-mono text-xs opacity-75">
                      ({v._count?.stock ?? 0} tersedia)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct .txt File Upload Box */}
          <div className="rounded-card border border-surface-border bg-surface-card p-4 sm:p-6 shadow-card space-y-4">
            <h2 className="text-base font-bold text-text-primary leading-snug">
              Unggah Berkas .txt ({selectedVariant?.name ?? "-"})
            </h2>
            <div className="border border-dashed border-surface-border rounded-btn p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-bg/30">
              <div className="flex items-center gap-3 min-w-0">
                <FileText
                  size={20}
                  className="text-brand-700 shrink-0"
                  aria-hidden="true"
                />
                <div className="text-xs min-w-0">
                  <span className="font-semibold text-text-primary block">
                    Pilih berkas teks biasa (.txt)
                  </span>
                  <span className="text-text-secondary block truncate">
                    {selectedTxtFile
                      ? `${selectedTxtFile.name} (${Math.max(1, Math.round(selectedTxtFile.size / 1024))} KB)`
                      : "Satu kode per baris, maksimal 5 MB"}
                  </span>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,text/plain"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Unggah berkas stok kode .txt"
              />
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Pilih File .txt
                </Button>
                {selectedTxtFile && (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    loading={isUploading}
                    onClick={handleUploadTxtFile}
                  >
                    <Upload size={15} aria-hidden="true" />
                    Unggah Sekarang
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Manual Textarea Upload Form */}
          <form
            onSubmit={handleUpload}
            className="rounded-card border border-surface-border bg-surface-card p-4 sm:p-6 shadow-card space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <h2 className="text-base font-bold text-text-primary leading-snug">
                Atau Tempel Kode Manual ({selectedVariant?.name ?? "-"})
              </h2>
              <span className="text-xs text-text-secondary shrink-0 whitespace-nowrap">
                1 baris = 1 kode
              </span>
            </div>

            <div>
              <label htmlFor="raw-stock-codes" className="sr-only">
                Daftar kode digital (satu kode per baris)
              </label>
              <textarea
                id="raw-stock-codes"
                rows={6}
                value={rawTextCodes}
                onChange={(e) => setRawTextCodes(e.target.value)}
                placeholder={`CONTOH-KODE-1234-ABCD\nCONTOH-KODE-5678-EFGH\nCONTOH-KODE-9012-IJKL`}
                className="w-full font-mono text-xs rounded-input border border-surface-border bg-surface-bg/50 p-3.5 text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-700"
              />
              <p className="mt-1.5 text-xs text-text-secondary">
                Baris kosong dan duplikat otomatis dilewati.
              </p>
            </div>

            {uploadResult && (
              <div className="p-4 rounded-btn border border-status-success/30 bg-green-50/60 space-y-1">
                <p className="text-sm font-semibold text-status-success flex items-center gap-1.5">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Diterima: {uploadResult.received} baris, Disimpan:{" "}
                  {uploadResult.added}, Total tersedia:{" "}
                  {uploadResult.availableStockCount}
                </p>
                {(uploadResult.duplicatesSkipped > 0 ||
                  uploadResult.emptySkipped > 0) && (
                  <p className="text-xs text-status-warning flex items-center gap-1.5">
                    <AlertTriangle size={14} aria-hidden="true" />
                    Dilewati: {uploadResult.duplicatesSkipped} duplikat dan{" "}
                    {uploadResult.emptySkipped} baris kosong.
                  </p>
                )}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isUploading}
            >
              <Upload size={16} aria-hidden="true" />
              Simpan Daftar Kode ke Stok
            </Button>
          </form>

          {/* Existing Stock Items List */}
          <section className="rounded-card border border-surface-border bg-surface-card p-4 sm:p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-text-primary">
                Daftar Item Stok ({selectedVariant?.name ?? "-"})
              </h2>
              <span className="text-xs text-text-secondary">
                Hanya stok Tersedia yang dapat dihapus
              </span>
            </div>

            {loadingItems ? (
              <p className="text-xs text-text-secondary">Memuat daftar item stok...</p>
            ) : stockItems.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Belum ada item stok pada varian ini.
              </p>
            ) : (
              <ul className="divide-y divide-surface-border" role="list">
                {stockItems.map((item) => {
                  const statusMeta = STOCK_STATUS_BADGE[item.status];
                  return (
                    <li
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-semibold text-text-primary">
                          {item.codePreview}
                        </span>
                        <Badge variant={statusMeta.variant}>
                          {statusMeta.label}
                        </Badge>
                      </div>

                      {item.status === "AVAILABLE" && (
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDeleteStock(item.id)}
                          aria-label={`Hapus item stok ${item.codePreview}`}
                          className="min-h-[36px] inline-flex items-center gap-1 rounded-btn border border-status-error/30 px-2.5 text-status-error hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Hapus
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
