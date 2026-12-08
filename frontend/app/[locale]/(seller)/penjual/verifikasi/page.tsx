"use client";

import { useState, useRef, useEffect, useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  ShieldCheck,
  Upload,
  AlertCircle,
  FolderOpen,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { submitSellerVerification, getSellerProfile } from "@/lib/api";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png"]);

const verifySchema = z.object({
  idNumber: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "Nomor KTP harus terdiri dari 16 digit angka"),
  fullName: z.string().trim().min(3, "Nama lengkap harus sesuai KTP"),
  bankName: z.string().trim().min(2, "Pilih atau tulis nama bank"),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{5,25}$/, "Nomor rekening harus berupa angka (minimal 5 digit)"),
  bankAccountName: z
    .string()
    .trim()
    .min(3, "Nama pemilik rekening harus sama dengan KTP"),
});

type VerifyForm = z.infer<typeof verifySchema>;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function VerifikasiTokoPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ktpInputId = useId();
  const ktpErrorId = `${ktpInputId}-error`;

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [ktpPreviewUrl, setKtpPreviewUrl] = useState<string | null>(null);
  const [ktpError, setKtpError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VerifyForm>({
    resolver: zodResolver(verifySchema),
  });

  // Revoke object URL on change or unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (ktpPreviewUrl) {
        URL.revokeObjectURL(ktpPreviewUrl);
      }
    };
  }, [ktpPreviewUrl]);

  const selectFile = (file: File | undefined) => {
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setKtpError("Format file harus JPG atau PNG.");
      toast("Format foto KTP hanya mendukung JPG atau PNG.", "error");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setKtpError("Ukuran file melebihi batas maksimal 5 MB.");
      toast("Ukuran foto KTP maksimal 5 MB.", "error");
      return;
    }

    if (ktpPreviewUrl) {
      URL.revokeObjectURL(ktpPreviewUrl);
    }

    setKtpError(null);
    setKtpFile(file);
    setKtpPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    selectFile(e.target.files?.[0]);
    // Reset value so picking the same file again still triggers onChange
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    selectFile(e.dataTransfer.files?.[0]);
  };

  const handleRemoveFile = () => {
    if (ktpPreviewUrl) {
      URL.revokeObjectURL(ktpPreviewUrl);
    }
    setKtpFile(null);
    setKtpPreviewUrl(null);
    setKtpError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const onSubmit = async (data: VerifyForm) => {
    if (!ktpFile) {
      setKtpError("Pilih foto KTP asli dari perangkat Anda terlebih dahulu.");
      toast("Lengkapi foto KTP sebelum mengirim pengajuan.", "warning");
      return;
    }

    setLoading(true);
    try {
      await submitSellerVerification({
        verifyMethod: "KTP",
        idNumber: data.idNumber,
        bankName: data.bankName,
        bankAccountNumber: data.bankAccountNumber,
        bankAccountName: data.bankAccountName,
        ktpImage: ktpFile,
      });
      setSubmitted(true);
      toast(
        "Dokumen verifikasi berhasil dikirim. Tim admin akan meninjau dalam 1x24 jam.",
        "success"
      );
    } catch (err: any) {
      toast(err.body?.message ?? "Gagal mengirim pengajuan verifikasi.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-screen-md mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary">
          Verifikasi Identitas Toko
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Dapatkan lencana Terverifikasi untuk meningkatkan kepercayaan pembeli dan mempercepat pencairan saldo.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-card border border-status-info/30 bg-brand-50/60 p-6 text-center space-y-3">
          <ShieldCheck size={36} className="text-status-info mx-auto" aria-hidden="true" />
          <h2 className="text-base font-bold text-text-primary">
            Dokumen Sedang Ditinjau Admin
          </h2>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Terima kasih telah mengajukan verifikasi. Berkas{" "}
            <span className="font-mono text-xs text-text-primary">
              {ktpFile?.name}
            </span>{" "}
            akan ditinjau tim admin paling lambat dalam 24 jam.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-5"
        >
          <div className="p-3.5 rounded-btn bg-amber-50/60 border border-status-warning/30 flex items-start gap-2.5">
            <AlertCircle
              size={18}
              className="text-status-warning shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs text-text-secondary leading-relaxed">
              Pastikan nama pada KTP sama persis dengan nama pada buku rekening bank untuk kelancaran verifikasi dan pencairan dana penjualan.
            </p>
          </div>

          <div className="space-y-4">
            <Input
              label="Nomor Induk Kependudukan (NIK KTP)"
              placeholder="3201xxxxxxxxxxxx"
              maxLength={16}
              inputMode="numeric"
              error={errors.idNumber?.message}
              {...register("idNumber")}
            />

            <Input
              label="Nama Lengkap (Sesuai KTP)"
              placeholder="Contoh: Budi Santoso"
              error={errors.fullName?.message}
              {...register("fullName")}
            />

            {/* File Picker Foto KTP */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={ktpInputId}
                className="text-sm font-medium text-text-primary"
              >
                Foto KTP Asli
              </label>

              <input
                ref={fileInputRef}
                id={ktpInputId}
                type="file"
                accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                aria-invalid={!!ktpError}
                aria-describedby={ktpError ? ktpErrorId : undefined}
                className="sr-only"
              />

              {ktpFile && ktpPreviewUrl ? (
                <div className="rounded-btn border border-surface-border bg-surface-bg/50 p-4 space-y-3">
                  <div className="overflow-hidden rounded-btn border border-surface-border bg-surface-card">
                    <img
                      src={ktpPreviewUrl}
                      alt={`Pratinjau KTP ${ktpFile.name}`}
                      width={480}
                      height={300}
                      className="aspect-[16/10] w-full max-h-64 object-contain bg-surface-bg"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {ktpFile.name}
                      </p>
                      <p className="text-xs font-mono text-text-secondary">
                        {formatFileSize(ktpFile.size)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={openFilePicker}
                      >
                        <RefreshCw size={14} aria-hidden="true" />
                        Ganti File
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveFile}
                        className="text-status-error hover:bg-red-50"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Hapus
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "border-2 border-dashed rounded-btn p-6 text-center flex flex-col items-center justify-center gap-2 transition-colors",
                    isDragging
                      ? "border-brand-700 bg-brand-50/70"
                      : ktpError
                      ? "border-status-error bg-red-50/40"
                      : "border-surface-border bg-surface-bg/40"
                  )}
                >
                  <Upload
                    size={22}
                    className="text-brand-700"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm text-text-primary font-medium">
                      Pilih foto KTP dari komputer atau HP Anda
                    </p>
                    <p className="text-xs text-text-secondary">
                      Format JPG atau PNG, maksimal 5 MB. Anda juga bisa seret file ke area ini.
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={openFilePicker}
                    className="mt-1"
                  >
                    <FolderOpen size={16} aria-hidden="true" />
                    Cari File Foto KTP
                  </Button>
                </div>
              )}

              {ktpError && (
                <p
                  id={ktpErrorId}
                  role="alert"
                  className="text-xs text-status-error"
                >
                  {ktpError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Nama Bank"
                placeholder="BCA / Mandiri / BRI / BNI"
                error={errors.bankName?.message}
                {...register("bankName")}
              />

              <Input
                label="Nomor Rekening"
                placeholder="1234567890"
                inputMode="numeric"
                error={errors.bankAccountNumber?.message}
                {...register("bankAccountNumber")}
              />
            </div>

            <Input
              label="Nama Pemilik Rekening"
              placeholder="Harus sesuai nama KTP"
              error={errors.bankAccountName?.message}
              {...register("bankAccountName")}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Kirim Pengajuan Verifikasi
          </Button>
        </form>
      )}
    </div>
  );
}
