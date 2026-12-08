"use client";

import { useState, useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCart } from "@/hooks/useCart";
import {
  createMarketplaceOrder,
  validateCheckoutVoucher,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { Tag, ShieldCheck } from "lucide-react";

const checkoutSchema = z.object({
  buyerName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama terlalu panjang"),
  buyerEmail: z
    .string()
    .trim()
    .email("Masukkan alamat email yang valid"),
  buyerPhone: z
    .string()
    .trim()
    .regex(/^(08|628)\d{8,11}$/, "Nomor WhatsApp tidak valid (contoh: 081234567890)"),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

interface AppliedVoucher {
  code: string;
  value: number;
}

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const router = useRouter();
  const { toast } = useToast();

  const [mounted, setMounted] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState<AppliedVoucher | null>(null);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [checkingVoucher, setCheckingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => setMounted(true), []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutForm>({ resolver: zodResolver(checkoutSchema) });

  const discount = appliedVoucher ? Math.min(appliedVoucher.value, subtotal) : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherError("Masukkan kode voucher.");
      return;
    }

    setCheckingVoucher(true);
    setVoucherError("");
    try {
      const res = await validateCheckoutVoucher(code, subtotal);
      setAppliedVoucher({ code: res.code, value: res.value });
      toast(`Voucher ${res.code} berhasil diterapkan.`, "success");
    } catch (err: any) {
      setAppliedVoucher(null);
      setVoucherError(err?.body?.message ?? "Kode voucher tidak dapat digunakan.");
    } finally {
      setCheckingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput("");
    setVoucherError("");
  };

  const onSubmit = async (data: CheckoutForm) => {
    setSubmitting(true);
    try {
      const res = await createMarketplaceOrder({
        buyerName: data.buyerName,
        buyerEmail: data.buyerEmail,
        buyerPhone: data.buyerPhone,
        voucherCode: appliedVoucher?.code,
        items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
      });

      try {
        localStorage.setItem(
          `lootgim-order-token-${res.invoiceNo}`,
          res.accessToken
        );
      } catch {
        // Ignore storage errors in restricted environments
      }

      clearCart();
      if (res.status === "DELIVERED" || res.status === "COMPLETED") {
        toast(`Pesanan ${res.invoiceNo} berhasil dibuat.`, "success");
        router.push(
          `/pesanan/${res.invoiceNo}?token=${encodeURIComponent(res.accessToken)}` as Parameters<typeof router.push>[0]
        );
      } else if (res.snapRedirectUrl) {
        window.location.href = res.snapRedirectUrl;
      } else {
        toast(`Pesanan ${res.invoiceNo} berhasil dibuat.`, "success");
        router.push(
          `/pembayaran/${res.invoiceNo}` as Parameters<typeof router.push>[0]
        );
      }
    } catch (err: any) {
      toast(
        err?.body?.message ?? "Gagal membuat pesanan. Periksa stok produk dan coba lagi.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) return null;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          variant="cart"
          title="Keranjang kosong"
          description="Tambahkan produk ke keranjang sebelum checkout."
          action={{ label: "Lihat katalog", onClick: () => router.push("/katalog") }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Checkout</h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]"
      >
        {/* Left: buyer info + voucher */}
        <div className="flex flex-col gap-5">
          <section
            aria-labelledby="buyer-heading"
            className="rounded-card border border-surface-border bg-surface-card shadow-card p-5 flex flex-col gap-4"
          >
            <h2
              id="buyer-heading"
              className="text-base font-semibold text-text-primary"
            >
              Data Penerima Kode
            </h2>
            <p className="text-xs text-text-secondary">
              Kode produk akan dikirim ke email di bawah ini dan langsung dapat dilihat setelah pembayaran berhasil.
            </p>

            <Input
              label="Nama lengkap"
              autoComplete="name"
              placeholder="Nama Anda"
              error={errors.buyerName?.message}
              {...register("buyerName")}
            />
            <Input
              label="Alamat email"
              type="email"
              autoComplete="email"
              placeholder="email@domain.com"
              hint="Kode produk dikirim ke email ini."
              error={errors.buyerEmail?.message}
              {...register("buyerEmail")}
            />
            <Input
              label="Nomor WhatsApp"
              type="tel"
              autoComplete="tel"
              placeholder="081234567890"
              hint="Format: 08xx atau 628xx, 10-13 digit."
              error={errors.buyerPhone?.message}
              {...register("buyerPhone")}
            />
          </section>

          <section
            aria-labelledby="voucher-heading"
            className="rounded-card border border-surface-border bg-surface-card shadow-card p-5"
          >
            <h2
              id="voucher-heading"
              className="text-base font-semibold text-text-primary mb-3 flex items-center gap-2"
            >
              <Tag size={16} aria-hidden="true" />
              Kode Voucher
            </h2>

            {appliedVoucher ? (
              <div className="flex items-center justify-between gap-3 rounded-btn border border-status-success/40 bg-green-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={16}
                    className="text-status-success"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-status-success">
                    {appliedVoucher.code}
                  </span>
                  <Badge variant="success">
                    Hemat {formatRupiah(appliedVoucher.value)}
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveVoucher}
                  className="text-xs text-status-error hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-status-error rounded"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    placeholder="Masukkan kode voucher (jika ada)"
                    value={voucherInput}
                    onChange={(e) => {
                      setVoucherInput(e.target.value.toUpperCase());
                      setVoucherError("");
                    }}
                    error={voucherError}
                    aria-label="Kode voucher"
                  />
                </div>
                <div className="pt-0.5">
                  <Button
                    type="button"
                    variant="secondary"
                    loading={checkingVoucher}
                    onClick={handleApplyVoucher}
                  >
                    Pakai
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right: order summary */}
        <aside
          aria-label="Ringkasan pesanan"
          className="lg:sticky lg:top-20 h-fit flex flex-col gap-4"
        >
          <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-5">
            <h2 className="text-base font-semibold text-text-primary mb-3">
              Pesanan ({items.reduce((n, i) => n + i.qty, 0)} item)
            </h2>
            <ul className="flex flex-col gap-3" role="list">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="text-text-primary line-clamp-1">{item.productName}</p>
                    <p className="text-xs text-text-secondary">
                      {item.variantName} x{item.qty}
                    </p>
                  </div>
                  <p className="shrink-0 font-medium text-text-primary">
                    {formatRupiah(item.price * item.qty)}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-5 flex flex-col gap-3">
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">Subtotal</dt>
                <dd className="font-medium">{formatRupiah(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-status-success">
                  <dt>Diskon voucher</dt>
                  <dd className="font-medium">-{formatRupiah(discount)}</dd>
                </div>
              )}
              <div className="border-t border-surface-border pt-2 flex justify-between font-bold text-text-primary text-base">
                <dt>Total</dt>
                <dd className="text-brand-700">{formatRupiah(total)}</dd>
              </div>
            </dl>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
            >
              {submitting ? "Memproses pesanan..." : "Buat Pesanan & Bayar"}
            </Button>

            <p className="text-center text-xs text-text-secondary">
              Dengan menekan tombol di atas, kamu menyetujui syarat dan ketentuan LootGim.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
