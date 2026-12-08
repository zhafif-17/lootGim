"use client";

import { useEffect, useState, useId, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  addSellerProductVariant,
  deleteSellerProductImage,
  getCategories,
  getSellerProduct,
  publishSellerProduct,
  resolveMediaUrl,
  updateSellerProduct,
  updateSellerVariant,
  uploadSellerProductImage,
  type CategoryItem,
  type SellerProductItem,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import {
  ArrowLeft,
  Layers,
  AlertCircle,
  Plus,
  RefreshCw,
  Eye,
  Check,
  ImagePlus,
  Trash2,
} from "lucide-react";

const editProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(5, "Nama produk minimal 5 karakter")
    .max(120, "Nama produk maksimal 120 karakter"),
  catalogKey: z
    .string()
    .trim()
    .min(3, "Catalog key wajib diisi")
    .max(160),
  categoryId: z.coerce.number().int().positive("Pilih kategori"),
  description: z.string().trim().min(50, "Deskripsi minimal 50 karakter"),
  warrantyDays: z.coerce
    .number()
    .int()
    .min(0, "Minimal 0 hari")
    .max(365, "Maksimal 365 hari"),
  affiliateCommissionPercent: z.coerce
    .number()
    .min(10, "Komisi affiliate minimal 10%")
    .max(20, "Komisi affiliate maksimal 20%"),
  status: z.enum(["DRAFT", "ACTIVE", "HIDDEN"]),
});

type EditProductForm = z.infer<typeof editProductSchema>;

interface EditProductClientProps {
  productId: number;
}

export function EditProductClient({ productId }: EditProductClientProps) {
  const { toast } = useToast();
  const categorySelectId = useId();
  const statusSelectId = useId();
  const descriptionId = useId();

  const [product, setProduct] = useState<SellerProductItem | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [newVariantName, setNewVariantName] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState("50000");
  const [addingVariant, setAddingVariant] = useState(false);
  const [updatingVariantId, setUpdatingVariantId] = useState<number | null>(null);
  const [variantDrafts, setVariantDrafts] = useState<
    Record<number, { name: string; price: string }>
  >({});

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditProductForm>({
    resolver: zodResolver(editProductSchema) as any,
  });

  const syncVariantDrafts = (prod: SellerProductItem) => {
    const next: Record<number, { name: string; price: string }> = {};
    for (const v of prod.variants) {
      next[v.id] = { name: v.name, price: String(v.price) };
    }
    setVariantDrafts(next);
  };

  const loadProduct = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [prod, cats] = await Promise.all([
        getSellerProduct(productId),
        getCategories("MARKETPLACE"),
      ]);
      setProduct(prod);
      syncVariantDrafts(prod);
      setCategories(cats);
      reset({
        name: prod.name,
        catalogKey: prod.catalogKey,
        categoryId: prod.categoryId,
        description: prod.description,
        warrantyDays: prod.warrantyDays,
        affiliateCommissionPercent: Number(prod.affiliateCommissionPercent),
        status: prod.status === "REJECTED" ? "HIDDEN" : prod.status,
      });
    } catch (err: any) {
      setErrorMsg(err?.body?.message ?? "Gagal memuat data produk.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const onSubmit = async (data: EditProductForm) => {
    setSaving(true);
    try {
      const updated = await updateSellerProduct(productId, data);
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              variants: updated.variants.length
                ? updated.variants
                : prev.variants,
            }
          : updated
      );
      toast("Perubahan produk berhasil disimpan.", "success");
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal menyimpan perubahan produk.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const published = await publishSellerProduct(productId);
      setProduct((prev) => (prev ? { ...prev, ...published } : published));
      reset((curr) => ({ ...curr, status: "ACTIVE" }));
      toast("Produk berhasil ditayangkan ke katalog publik.", "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menayangkan produk.", "error");
    } finally {
      setPublishing(false);
    }
  };

  const handleProductImageChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast("Format gambar harus JPG, PNG, atau WebP.", "warning");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Ukuran gambar maksimal 5 MB.", "warning");
      return;
    }

    setUploadingImage(true);
    try {
      const updated = await uploadSellerProductImage(productId, file);
      setProduct((prev) =>
        prev ? { ...prev, imageUrl: updated.imageUrl } : prev
      );
      toast("Foto produk berhasil diperbarui.", "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal mengunggah foto produk.", "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveProductImage = async () => {
    setUploadingImage(true);
    try {
      const updated = await deleteSellerProductImage(productId);
      setProduct((prev) =>
        prev ? { ...prev, imageUrl: updated.imageUrl } : prev
      );
      toast("Foto produk dihapus.", "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menghapus foto produk.", "error");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newVariantPrice);
    if (!newVariantName.trim()) {
      toast("Nama varian baru wajib diisi.", "warning");
      return;
    }
    if (!Number.isInteger(priceNum) || priceNum < 1 || priceNum > 10000000) {
      toast("Harga varian harus antara Rp 1 dan Rp 10.000.000.", "warning");
      return;
    }

    setAddingVariant(true);
    try {
      const created = await addSellerProductVariant(productId, {
        name: newVariantName.trim(),
        price: priceNum,
      });
      setProduct((prev) =>
        prev ? { ...prev, variants: [...prev.variants, created] } : prev
      );
      setVariantDrafts((prev) => ({
        ...prev,
        [created.id]: { name: created.name, price: String(created.price) },
      }));
      setNewVariantName("");
      setNewVariantPrice("50000");
      toast(`Varian "${created.name}" berhasil ditambahkan.`, "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menambahkan varian baru.", "error");
    } finally {
      setAddingVariant(false);
    }
  };

  const handleSaveVariantEdit = async (variantId: number) => {
    const draft = variantDrafts[variantId];
    if (!draft) return;
    const priceNum = Number(draft.price);
    if (!draft.name.trim()) {
      toast("Nama varian wajib diisi.", "warning");
      return;
    }
    if (!Number.isInteger(priceNum) || priceNum < 1 || priceNum > 10000000) {
      toast("Harga varian harus antara Rp 1 dan Rp 10.000.000.", "warning");
      return;
    }

    setUpdatingVariantId(variantId);
    try {
      const updated = await updateSellerVariant(variantId, {
        name: draft.name.trim(),
        price: priceNum,
      });
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              variants: prev.variants.map((v) =>
                v.id === variantId ? updated : v
              ),
            }
          : prev
      );
      toast(`Varian "${updated.name}" diperbarui.`, "success");
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal menyimpan varian.", "error");
    } finally {
      setUpdatingVariantId(null);
    }
  };

  const handleToggleVariantActive = async (
    variantId: number,
    currentActive: boolean
  ) => {
    setUpdatingVariantId(variantId);
    try {
      const updated = await updateSellerVariant(variantId, {
        isActive: !currentActive,
      });
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              variants: prev.variants.map((v) =>
                v.id === variantId ? updated : v
              ),
            }
          : prev
      );
      toast(
        updated.isActive ? "Varian diaktifkan." : "Varian dinonaktifkan.",
        "success"
      );
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal memperbarui status varian.", "error");
    } finally {
      setUpdatingVariantId(null);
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
          <p className="text-sm text-text-secondary">Memuat detail produk...</p>
          <div className="h-12 rounded-btn bg-surface-bg animate-pulse" />
          <div className="h-40 rounded-btn bg-surface-bg animate-pulse" />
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-text-primary">
                Edit Produk: {product.name}
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Perbarui informasi produk, status tayang, dan varian harga.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {product.status !== "ACTIVE" && product.status !== "REJECTED" && (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  loading={publishing}
                  onClick={handlePublish}
                >
                  <Eye size={15} aria-hidden="true" />
                  Tayangkan
                </Button>
              )}
              <Link
                href={`/penjual/produk/${product.id}/stok`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn border border-brand-700 bg-surface-card px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 transition-colors w-fit cursor-pointer"
              >
                <Layers size={14} aria-hidden="true" />
                Kelola Stok Digital
              </Link>
            </div>
          </div>

          {/* Product image section */}
          <section className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4">
            <h2 className="text-base font-bold text-text-primary">
              Foto Produk
            </h2>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleProductImageChange}
              className="hidden"
              aria-label="Pilih foto produk"
            />
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {resolveMediaUrl(product.imageUrl) ? (
                <img
                  src={resolveMediaUrl(product.imageUrl)!}
                  alt={product.name}
                  width={112}
                  height={112}
                  className="h-28 w-28 rounded-btn object-cover border border-surface-border shrink-0"
                />
              ) : (
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-btn border border-dashed border-surface-border bg-brand-50 text-brand-400">
                  <ImagePlus size={28} aria-hidden="true" />
                </div>
              )}

              <div className="space-y-2 text-xs text-text-secondary">
                <p>
                  Format JPG, PNG, atau WebP (maks. 5 MB). Foto akan tampil di beranda, katalog, dan halaman detail produk.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={uploadingImage}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImagePlus size={14} aria-hidden="true" />
                    {product.imageUrl ? "Ganti Foto" : "Unggah Foto"}
                  </Button>
                  {product.imageUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      loading={uploadingImage}
                      onClick={handleRemoveProductImage}
                      className="text-status-error hover:bg-red-50"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Hapus Foto
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-5"
          >
            <Input
              label="Nama Produk"
              error={errors.name?.message}
              {...register("name")}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Catalog Key"
                error={errors.catalogKey?.message}
                {...register("catalogKey")}
              />

              <div>
                <label
                  htmlFor={categorySelectId}
                  className="text-sm font-medium text-text-primary mb-1 block"
                >
                  Kategori
                </label>
                <select
                  id={categorySelectId}
                  {...register("categoryId")}
                  className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="mt-1 text-xs text-status-error">
                    {errors.categoryId.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={descriptionId}
                className="text-sm font-medium text-text-primary mb-1 block"
              >
                Deskripsi (min. 50 karakter)
              </label>
              <textarea
                id={descriptionId}
                rows={4}
                className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700"
                {...register("description")}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-status-error">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Masa Garansi (Hari)"
                type="number"
                min={0}
                max={365}
                error={errors.warrantyDays?.message}
                {...register("warrantyDays")}
              />

              <Input
                label="Komisi Affiliate (%)"
                type="number"
                min={10}
                max={20}
                error={errors.affiliateCommissionPercent?.message}
                {...register("affiliateCommissionPercent")}
              />

              <div>
                <label
                  htmlFor={statusSelectId}
                  className="text-sm font-medium text-text-primary mb-1 block"
                >
                  Status Produk
                </label>
                <select
                  id={statusSelectId}
                  {...register("status")}
                  className="w-full min-h-[44px] rounded-input border border-surface-border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
                >
                  <option value="DRAFT">Draf (DRAFT)</option>
                  <option value="ACTIVE">Tayang di Katalog (ACTIVE)</option>
                  <option value="HIDDEN">Disembunyikan (HIDDEN)</option>
                </select>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={saving}
            >
              Simpan Perubahan Produk
            </Button>
          </form>

          {/* Variant Management */}
          <section className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4">
            <h2 className="text-base font-bold text-text-primary">
              Daftar Varian &amp; Stok Aktif
            </h2>

            <div className="space-y-3">
              {product.variants.map((v) => {
                const draft = variantDrafts[v.id] ?? {
                  name: v.name,
                  price: String(v.price),
                };

                return (
                  <div
                    key={v.id}
                    className="flex flex-col gap-3 p-3.5 rounded-btn border border-surface-border bg-surface-bg/40 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={v.isActive ? "success" : "neutral"}>
                          {v.isActive ? "Aktif" : "Nonaktif"}
                        </Badge>
                        <span className="text-xs text-text-secondary">
                          Stok tersedia: {v._count?.stock ?? 0} unit
                        </span>
                      </div>
                      <span className="font-bold text-brand-700">
                        {formatRupiah(v.price)}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                      <div className="flex-1">
                        <Input
                          aria-label={`Ubah nama varian ${v.name}`}
                          value={draft.name}
                          onChange={(e) =>
                            setVariantDrafts((prev) => ({
                              ...prev,
                              [v.id]: { ...draft, name: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="sm:w-36">
                        <Input
                          aria-label={`Ubah harga varian ${v.name}`}
                          type="number"
                          min={1}
                          max={10000000}
                          value={draft.price}
                          onChange={(e) =>
                            setVariantDrafts((prev) => ({
                              ...prev,
                              [v.id]: { ...draft, price: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button
                          type="button"
                          variant="secondary"
                          size="md"
                          loading={updatingVariantId === v.id}
                          onClick={() => handleSaveVariantEdit(v.id)}
                        >
                          <Check size={14} aria-hidden="true" />
                          Simpan
                        </Button>
                        <button
                          type="button"
                          disabled={updatingVariantId === v.id}
                          onClick={() =>
                            handleToggleVariantActive(v.id, v.isActive)
                          }
                          className="min-h-[44px] rounded-btn border border-surface-border bg-surface-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-bg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {v.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAddVariant}
              className="pt-4 border-t border-surface-border space-y-3"
            >
              <h3 className="text-sm font-semibold text-text-primary">
                Tambah Varian Baru
              </h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <Input
                    aria-label="Nama varian baru"
                    placeholder="Contoh: Paket 6 Bulan"
                    value={newVariantName}
                    onChange={(e) => setNewVariantName(e.target.value)}
                  />
                </div>
                <div className="sm:w-44">
                  <Input
                    aria-label="Harga varian baru"
                    type="number"
                    min={1}
                    max={10000000}
                    placeholder="Harga (Rp)"
                    value={newVariantPrice}
                    onChange={(e) => setNewVariantPrice(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  variant="secondary"
                  loading={addingVariant}
                  className="shrink-0"
                >
                  <Plus size={15} aria-hidden="true" />
                  Tambah Varian
                </Button>
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
