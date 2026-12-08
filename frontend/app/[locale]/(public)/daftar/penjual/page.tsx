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
import { Store, ShieldCheck } from "lucide-react";
import { registerSeller } from "@/lib/api";

const sellerRegisterSchema = z.object({
  storeName: z.string().min(3, "Nama toko minimal 3 karakter"),
  ownerName: z.string().min(2, "Nama pemilik minimal 2 karakter"),
  email: z.string().email("Format email tidak valid"),
  whatsapp: z
    .string()
    .regex(/^(08|628)\d{8,11}$/, "Format nomor WhatsApp tidak valid (contoh: 081234567890)"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

type SellerRegisterForm = z.infer<typeof sellerRegisterSchema>;

export default function DaftarPenjualPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SellerRegisterForm>({
    resolver: zodResolver(sellerRegisterSchema),
  });

  const onSubmit = async (_data: SellerRegisterForm) => {
    setLoading(true);
    try {
      const result = await registerSeller({
        storeName: _data.storeName,
        ownerName: _data.ownerName,
        email: _data.email,
        password: _data.password,
      });

      toast(`Toko ${result.user.seller.storeName} berhasil didaftarkan.`, "success");
      router.push("/penjual/verifikasi" as Parameters<typeof router.push>[0]);
    } catch (err: any) {
      toast(err.body?.message ?? "Pendaftaran gagal. Coba lagi.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-screen-sm px-4 py-10 sm:px-6">
      <div className="rounded-card border border-surface-border bg-surface-card p-6 sm:p-8 shadow-card">
        <div className="text-center mb-6">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-2">
            <Store size={24} />
          </span>
          <h1 className="text-2xl font-bold text-text-primary">Buka Toko Gratis</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Mulai jual akun, lisensi, voucher dengan sistem escrow & pengiriman instan otomatis.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Input
            label="Nama Toko"
            placeholder="Contoh: Toko Lisensi Murah"
            error={errors.storeName?.message}
            {...register("storeName")}
          />

          <Input
            label="Nama Pemilik"
            placeholder="Sesuai KTP / Rekening Bank"
            autoComplete="name"
            error={errors.ownerName?.message}
            {...register("ownerName")}
          />

          <Input
            label="Alamat Email"
            type="email"
            placeholder="toko@domain.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Nomor WhatsApp"
            type="tel"
            placeholder="081234567890"
            hint="Digunakan untuk notifikasi klaim garansi & transaksi"
            error={errors.whatsapp?.message}
            {...register("whatsapp")}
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
            Daftar Sebagai Penjual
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
            <ShieldCheck size={13} className="text-status-success" />
            Gratis tanpa biaya pendaftaran bulanan. Komisi platform hanya dari transaksi sukses.
          </p>
        </div>
      </div>
    </div>
  );
}

