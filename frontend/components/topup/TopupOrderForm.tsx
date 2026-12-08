"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { DummyTopupProduct } from "@/lib/dummy-data";
import { formatRupiah } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ShieldCheck, Zap } from "lucide-react";

interface TopupOrderFormProps {
  product: DummyTopupProduct;
  categorySlug: string;
}

export function TopupOrderForm({ product, categorySlug }: TopupOrderFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Schema adjustments based on category
  const isGame = categorySlug === "top-up-game";
  const isPln = categorySlug === "token-pln";

  const schema = z.object({
    targetId: z
      .string()
      .min(4, "Nomor tujuan minimal 4 karakter")
      .max(25, "Nomor tujuan terlalu panjang"),
    serverId: isGame
      ? z.string().min(1, "Server / Zone ID wajib diisi")
      : z.string().optional(),
  });

  type FormData = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (_data: FormData) => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));
    // Simulated instant redirect to payment with dummy invoice
    router.push("/pembayaran/LG-261125-TOPUP1" as Parameters<typeof router.push>[0]);
  };

  const targetLabel = isGame
    ? "User ID Game"
    : isPln
    ? "Nomor Meter / ID Pelanggan PLN"
    : "Nomor Handphone (08xx)";

  const targetPlaceholder = isGame
    ? "Contoh: 12345678"
    : isPln
    ? "Contoh: 14012345678"
    : "Contoh: 081234567890";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card flex flex-col gap-5"
    >
      <div>
        <h2 className="text-base font-bold text-text-primary mb-1">
          Lengkapi Data Tujuan
        </h2>
        <p className="text-xs text-text-secondary">
          Pastikan ID / Nomor tujuan sudah benar. Kesalahan input data di luar tanggung jawab sistem.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <Input
          label={targetLabel}
          placeholder={targetPlaceholder}
          error={errors.targetId?.message}
          {...register("targetId")}
        />

        {isGame && (
          <Input
            label="Zone ID / Server ID"
            placeholder="Contoh: 2024"
            error={errors.serverId?.message}
            {...register("serverId")}
          />
        )}
      </div>

      <div className="rounded-btn bg-surface-bg p-4 border border-surface-border flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Produk</span>
          <span className="font-medium text-text-primary">{product.productName}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-secondary">Metode</span>
          <span className="font-medium text-text-primary flex items-center gap-1">
            <Zap size={13} className="text-brand-700" />
            Otomatis Digiflazz
          </span>
        </div>
        <div className="border-t border-surface-border pt-2 flex justify-between font-bold">
          <span className="text-text-primary">Total Bayar</span>
          <span className="text-brand-700 text-base">{formatRupiah(product.price)}</span>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={submitting}
      >
        Bayar Sekarang
      </Button>

      <div className="flex items-center justify-center gap-1.5 text-xs text-text-secondary">
        <ShieldCheck size={14} className="text-status-success" />
        Dana dijamin kembali jika transaksi gagal.
      </div>
    </form>
  );
}

