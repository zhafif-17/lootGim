"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { TrendingUp, Gift } from "lucide-react";

const affiliateRegisterSchema = z.object({
  fullName: z.string().min(2, "Nama lengkap minimal 2 karakter"),
  email: z.string().email("Format email tidak valid"),
  whatsapp: z
    .string()
    .regex(/^(08|628)\d{8,11}$/, "Format nomor WhatsApp tidak valid (contoh: 081234567890)"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
  preferredCode: z
    .string()
    .min(3, "Kode referral minimal 3 karakter")
    .max(12, "Kode referral maksimal 12 karakter")
    .regex(/^[A-Z0-9]+$/i, "Hanya huruf dan angka"),
});

type AffiliateRegisterForm = z.infer<typeof affiliateRegisterSchema>;

export default function DaftarAffiliatePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AffiliateRegisterForm>({
    resolver: zodResolver(affiliateRegisterSchema),
  });

  const onSubmit = async (_data: AffiliateRegisterForm) => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 700));
    toast("Pendaftaran mitra affiliate berhasil! Tautan referral aktif.", "success");
    router.push("/affiliate" as Parameters<typeof router.push>[0]);
  };

  return (
    <div className="mx-auto max-w-screen-sm px-4 py-10 sm:px-6">
      <div className="rounded-card border border-surface-border bg-surface-card p-6 sm:p-8 shadow-card">
        <div className="text-center mb-6">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-2">
            <TrendingUp size={24} />
          </span>
          <h1 className="text-2xl font-bold text-text-primary">Daftar Mitra Affiliate</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Bagikan link referral produk digital LootGim, dapatkan komisi langsung setiap kali ada transaksi.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Input
            label="Nama Lengkap"
            placeholder="Sesuai nama rekening pencairan"
            autoComplete="name"
            error={errors.fullName?.message}
            {...register("fullName")}
          />

          <Input
            label="Alamat Email"
            type="email"
            placeholder="affiliate@domain.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Nomor WhatsApp"
            type="tel"
            placeholder="081234567890"
            error={errors.whatsapp?.message}
            {...register("whatsapp")}
          />

          <Input
            label="Permintaan Kode Referral"
            placeholder="Contoh: CUAN2026"
            className="uppercase font-mono"
            hint="Akan digunakan sebagai suffix link afiliasi Anda"
            error={errors.preferredCode?.message}
            {...register("preferredCode", {
              setValueAs: (v: string) => v.trim().toUpperCase(),
            })}
          />

          <Input
            label="Kata Sandi"
            type="password"
            placeholder="Minimal 6 karakter"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            className="mt-2"
          >
            Gabung Mitra Affiliate
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-surface-border text-center flex flex-col gap-2 text-xs text-text-secondary">
          <p>
            Sudah memiliki akun?{" "}
            <Link href="/masuk" className="font-semibold text-brand-700 hover:underline">
              Masuk di sini
            </Link>
          </p>
          <p className="text-[11px] text-text-secondary/80 flex items-center justify-center gap-1 mt-1">
            <Gift size={13} className="text-status-success" />
            Pencairan komisi cepat dengan minimal penarikan Rp 50.000.
          </p>
        </div>
      </div>
    </div>
  );
}

