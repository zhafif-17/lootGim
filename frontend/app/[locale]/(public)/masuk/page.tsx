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
import { LogIn, ShieldCheck } from "lucide-react";
import { loginSeller } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function MasukPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const result = await loginSeller(data);
      const role = result.user.role;
      const seller = result.user.seller;

      toast(`Berhasil masuk sebagai ${role.toLowerCase()}.`, "success");

      if (role === "ADMIN") {
        router.push("/admin" as Parameters<typeof router.push>[0]);
      } else if (role === "AFFILIATE") {
        router.push("/affiliate" as Parameters<typeof router.push>[0]);
      } else if (role === "SELLER") {
        if (seller?.status === "VERIFIED") {
          router.push("/penjual" as Parameters<typeof router.push>[0]);
        } else if (seller?.status === "PENDING") {
          router.push("/penjual/verifikasi" as Parameters<typeof router.push>[0]);
        } else {
          router.push("/penjual" as Parameters<typeof router.push>[0]);
        }
      }
    } catch (err: any) {
      const rawMsg = String(err?.body?.message ?? "");
      if (err?.status === 429 || rawMsg.includes("ThrottlerException")) {
        toast(
          "Terlalu banyak percobaan login (maksimal 5 kali per 5 menit). Tunggu sebentar lalu coba lagi.",
          "error"
        );
      } else {
        toast(rawMsg || "Login gagal. Periksa email dan kata sandi Anda.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-screen-sm px-4 py-12 sm:px-6">
      <div className="rounded-card border border-surface-border bg-surface-card p-6 sm:p-8 shadow-card">
        <div className="text-center mb-6">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-2">
            <LogIn size={24} />
          </span>
          <h1 className="text-2xl font-bold text-text-primary">Masuk ke Akun</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Akses dashboard penjual, affiliate, atau admin LootGim.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Input
            label="Alamat Email"
            type="email"
            placeholder="nama@domain.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Kata Sandi"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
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
            Masuk
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-surface-border text-center flex flex-col gap-2 text-xs text-text-secondary">
          <p>
            Belum punya akun?{" "}
            <Link href="/daftar/penjual" className="font-semibold text-brand-700 hover:underline">
              Daftar Penjual
            </Link>{" "}
            atau{" "}
            <Link href="/daftar/affiliate" className="font-semibold text-brand-700 hover:underline">
              Daftar Affiliate
            </Link>
          </p>
          <p className="text-[11px] text-text-secondary/80 flex items-center justify-center gap-1 mt-1">
            <ShieldCheck size={13} className="text-status-success" />
            Keamanan akun dilindungi enkripsi standar industri.
          </p>
        </div>
      </div>
    </div>
  );
}

