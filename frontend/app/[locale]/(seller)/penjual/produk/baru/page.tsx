"use client";

import { useState, useEffect, useId, useRef } from "react";
import { useRouter, Link } from "@/i18n/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  createSellerProduct,
  getCategories,
  getSellerProfile,
  uploadSellerProductImage,
  type CategoryItem,
} from "@/lib/api";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ShieldAlert,
  AlertCircle,
  ImagePlus,
  RefreshCw,
} from "lucide-react";

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(5, "Nama produk minimal 5 karakter")
    .max(120, "Nama produk maksimal 120 karakter"),
  catalogKey: z
    .string()
    .trim()
    .min(3, "Catalog key wajib diisi untuk agregasi katalog")
    .max(160, "Catalog key maksimal 160 karakter"),
  categoryId: z.coerce.number().int().positive("Pilih kategori produk"),
  description: z.string().trim().min(50, "Deskripsi minimal 50 karakter"),
  warrantyDays: z.coerce
    .number()
    .int("Masa garansi harus bilangan bulat")
    .min(0, "Hari garansi minimal 0")
    .max(365, "Hari garansi maksimal 365"),
  affiliateCommissionPercent: z.coerce
    .number()
    .min(10, "Komisi affiliate minimal 10%")
    .max(20, "Komisi affiliate maksimal 20%"),
  variants: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Nama varian wajib diisi"),
        price: z.coerce
          .number()
          .int("Harga harus bilangan bulat")
          .min(1, "Harga minimal Rp 1")
          .max(10000000, "Harga maksimal Rp 10.000.000"),
      })
    )
    .min(1, "Minimal harus ada 1 varian produk"),
});

type ProductFormData = z.infer<typeof productSchema>;

export default function TambahProdukBaruPage() {
  const router = useRouter();
  const { toast } = useToast();
  const categorySelectId = useId();
  const descriptionId = useId();
  const imageInputId = useId();
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [sellerStatus, setSellerStatus] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema) as any,
    defaultValues: {
      warrantyDays: 30,
      affiliateCommissionPercent: 10,
      variants: [{ name: "Standar (1 Bulan)", price: 50000 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });

  const watchedName = watch("name");
  const watchedCatalogKey = watch("catalogKey");

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  useEffect(() => {
    let active = true;
    async function init() {
      setInitLoading(true);
      setInitError(null);
      try {
        const [cats, profile] = await Promise.all([
          getCategories("MARKETPLACE"),
          getSellerProfile(),
        ]);
        if (!active) return;
        setCategories(cats);
        setSellerStatus(profile.status);
        if (cats.length > 0) {
          setValue("categoryId", cats[0].id);
        }
      } catch (err: any) {
        if (!active) return;
        setInitError(
          err?.body?.message ??
            "Gagal memuat kategori atau profil toko. Pastikan Anda sudah masuk sebagai penjual."
        );
      } finally {
        if (active) setInitLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [setValue]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
      toast("Format gambar harus JPG, PNG, atau WebP.", "warning");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      toast("Ukuran gambar maksimal 5 MB.", "warning");
      e.target.value = "";
      return;
    }

    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
  };

  const generateCatalogKey = () => {
    if (!watchedName) return;
    const slug = watchedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (slug && !watchedCatalogKey) {
      setValue("catalogKey", slug, { shouldValidate: true });
    }
  };

  const onSubmit = async (data: ProductFormData) => {
    setLoading(true);
    try {
      const created = await createSellerProduct({
        name: data.name,
        catalogKey: data.catalogKey,
        categoryId: data.categoryId,
        description: data.description,
        warrantyDays: data.warrantyDays,
        affiliateCommissionPercent: data.affiliateCommissionPercent,
        variants: data.variants,
      });

      if (imageFile) {
        try {
          await uploadSellerProductImage(created.id, imageFile);
        } catch (imgErr: any) {
          toast(
            imgErr?.body?.message ??
              "Produk tersimpan, namun foto gagal diunggah. Anda bisa mengunggahnya di halaman Edit.",
            "warning"
          );
        }
      }

      toast(
        "Produk berhasil disimpan sebagai draf! Silakan unggah stok kode lalu tayangkan produk.",
        "success"
      );
      router.push(
        `/penjual/produk/${created.id}/stok` as Parameters<typeof router.push>[0]
      );
    } catch (err: any) {
      toast(
        err?.body?.message ??
          "Gagal menyimpan produk. Periksa kembali isian Anda.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const isNotVerified = Boolean(sellerStatus && sellerStatus !== "VERIFIED");

  return (
    <div className="max-w-screen-md mx-auto space-y-6">
      <Link
        href="/penjual/produk"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 cursor-pointer"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Daftar Produk
      </Link>

      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Tambah Produk Digital Baru
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Produk baru disimpan sebagai draf. Setelah unggah stok kode, Anda dapat menayangkannya ke katalog.
        </p>
      </div>

      {initLoading && (
        <div
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-4"
          aria-busy="true"
        >
          <p className="text-sm text-text-secondary">
            Memuat data kategori dan status toko...
          </p>
          <div className="h-10 rounded-btn bg-surface-bg animate-pulse" />
          <div className="h-24 rounded-btn bg-surface-bg animate-pulse" />
        </div>
      )}

      {!initLoading && initError && (
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/60 p-6 text-center space-y-3"
        >
          <AlertCircle
            size={28}
            className="text-status-error mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">{initError}</p>
          <Link
            href="/masuk"
            className="inline-flex min-h-[44px] items-center rounded-btn bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors cursor-pointer"
          >
            Masuk ke Akun Penjual
          </Link>
        </div>
      )}

      {!initLoading && !initError && isNotVerified && (
        <div className="rounded-card border border-status-warning/40 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert
              size={20}
              className="text-status-warning shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-sm">
              <p className="font-semibold text-text-primary">
                Toko Anda berstatus {sellerStatus}
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                Hanya toko terverifikasi (VERIFIED) yang dapat menambah dan menayangkan produk.
              </p>
            </div>
          </div>
          {sellerStatus !== "BLOCKED" && (
            <Link
              href="/penjual/verifikasi"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-btn bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 transition-colors cursor-pointer"
            >
              Verifikasi Toko Sekarang
            </Link>
          )}
        </div>
      )}

      {!initLoading && !initError && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-5"
        >
          {/* Product image upload */}
          <div className="space-y-2">
            <label
              htmlFor={imageInputId}
              className="text-sm font-medium text-text-primary block"
            >
              Foto Produk (Opsional)
            </label>
            <input
              ref={imageInputRef}
              id={imageInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleImageChange}
              className="sr-only"
            />

            {imageFile && imagePreviewUrl ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-btn border border-surface-border bg-surface-bg/40 p-3">
                <img
                  src={imagePreviewUrl}
                  alt={`Pratinjau foto ${imageFile.name}`}
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-btn object-cover border border-surface-border shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {imageFile.name}
                  </p>
                  <p className="text-xs text-text-secondary font-mono">
                    {Math.max(1, Math.round(imageFile.size / 1024))} KB
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      Ganti Foto
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveImage}
                      className="text-status-error hover:bg-red-50"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Hapus
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-btn border border-dashed border-surface-border bg-surface-bg/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ImagePlus
                    size={22}
                    className="text-brand-700 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-text-primary block">
                      Unggah foto sampul produk
                    </span>
                    <span className="text-text-secondary">
                      Format JPG, PNG, atau WebP, maksimal 5 MB. Rasio 1:1 disarankan.
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => imageInputRef.current?.click()}
                  className="shrink-0"
                >
                  Pilih Gambar
                </Button>
              </div>
            )}
          </div>

          <Input
            label="Nama Produk"
            placeholder="Contoh: Canva Pro Edu 1 Tahun"
            error={errors.name?.message}
            {...register("name")}
            onBlur={(e) => {
              register("name").onBlur(e);
              generateCatalogKey();
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Catalog Key (Pencarian Katalog)"
              placeholder="canva-pro-software"
              hint="Digunakan untuk membandingkan harga di halaman produk yang sama"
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
              Deskripsi Lengkap (min. 50 karakter)
            </label>
            <textarea
              id={descriptionId}
              rows={4}
              placeholder="Jelaskan fitur, cara klaim, dan ketentuan produk secara lengkap..."
              className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-brand-700"
              {...register("description")}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-status-error">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              hint="Rentang komisi 10 sampai 20 persen dari harga produk"
              error={errors.affiliateCommissionPercent?.message}
              {...register("affiliateCommissionPercent")}
            />
          </div>

          {/* Dynamic variants */}
          <div className="pt-4 border-t border-surface-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-text-primary">
                Varian Produk &amp; Harga
              </h2>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => append({ name: "", price: 20000 })}
              >
                <Plus size={14} aria-hidden="true" />
                Tambah Varian
              </Button>
            </div>

            <div className="space-y-3">
              {fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="flex flex-col sm:flex-row sm:items-start gap-3 p-3 rounded-btn border border-surface-border bg-surface-bg/40"
                >
                  <div className="flex-1">
                    <Input
                      aria-label={`Nama varian ${idx + 1}`}
                      placeholder="Nama Varian (misal: 1 Bulan)"
                      error={errors.variants?.[idx]?.name?.message}
                      {...register(`variants.${idx}.name` as const)}
                    />
                  </div>
                  <div className="sm:w-44">
                    <Input
                      aria-label={`Harga varian ${idx + 1}`}
                      type="number"
                      min={1}
                      max={10000000}
                      placeholder="Harga (Rp)"
                      error={errors.variants?.[idx]?.price?.message}
                      {...register(`variants.${idx}.price` as const)}
                    />
                  </div>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(idx)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 text-status-error hover:bg-red-50 rounded-btn transition-colors cursor-pointer"
                      aria-label={`Hapus varian ${idx + 1}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            disabled={isNotVerified}
            className="mt-4"
          >
            Simpan Produk
          </Button>
        </form>
      )}
    </div>
  );
}
