"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  getInvoiceStatus,
  type InvoiceStatusResponse,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Link } from "@/i18n/navigation";
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Receipt,
} from "lucide-react";

type StatusVariant = "warning" | "success" | "error" | "neutral" | "info";

const STATUS_LABELS: Record<
  "id" | "en",
  Record<string, { label: string; variant: StatusVariant }>
> = {
  id: {
    PENDING_PAYMENT: { label: "Menunggu Pembayaran", variant: "warning" },
    PAID: { label: "Dibayar", variant: "success" },
    DELIVERED: { label: "Kode Terkirim", variant: "success" },
    COMPLETED: { label: "Selesai", variant: "success" },
    DISPUTED: { label: "Dalam Sengketa", variant: "warning" },
    EXPIRED: { label: "Kedaluwarsa", variant: "warning" },
    FAILED: { label: "Gagal", variant: "error" },
    REFUNDED: { label: "Dikembalikan", variant: "info" },
  },
  en: {
    PENDING_PAYMENT: { label: "Pending Payment", variant: "warning" },
    PAID: { label: "Paid", variant: "success" },
    DELIVERED: { label: "Delivered", variant: "success" },
    COMPLETED: { label: "Completed", variant: "success" },
    DISPUTED: { label: "Disputed", variant: "warning" },
    EXPIRED: { label: "Expired", variant: "warning" },
    FAILED: { label: "Failed", variant: "error" },
    REFUNDED: { label: "Refunded", variant: "info" },
  },
};

const COPY = {
  id: {
    title: "Cek Status Pesanan",
    subtitle:
      "Masukkan nomor invoice yang kamu terima untuk melihat status pesananmu.",
    invoiceLabel: "Nomor Invoice",
    invoiceHint: "Format: LG-YYMMDD-XXXXXX. Gunakan huruf kapital.",
    invoiceRequired: "Masukkan nomor invoice.",
    invoiceInvalid: "Format tidak valid. Contoh: LG-261203-A7K9Q2",
    submitIdle: "Cek Pesanan",
    submitBusy: "Mencari...",
    notFoundTitle: "Invoice tidak ditemukan",
    rateLimitMsg:
      "Terlalu banyak permintaan pengecekan invoice. Tunggu 1 menit lalu coba lagi.",
    lastUpdated: "Terakhir diperbarui",
    discount: "Diskon",
    total: "Total",
    seeCode: "Lihat kode produk",
    seePayment: "Lihat status pembayaran",
    dateLocale: "id-ID",
  },
  en: {
    title: "Check Order Status",
    subtitle: "Enter your invoice number to view your current order status.",
    invoiceLabel: "Invoice Number",
    invoiceHint: "Format: LG-YYMMDD-XXXXXX (uppercase).",
    invoiceRequired: "Please enter an invoice number.",
    invoiceInvalid: "Invalid format. Example: LG-261203-A7K9Q2",
    submitIdle: "Check Order",
    submitBusy: "Checking...",
    notFoundTitle: "Invoice not found",
    rateLimitMsg:
      "Too many invoice lookup requests. Please wait 1 minute and try again.",
    lastUpdated: "Last updated",
    discount: "Discount",
    total: "Total",
    seeCode: "View product code",
    seePayment: "View payment status",
    dateLocale: "en-US",
  },
} as const;

function StatusIcon({ status }: { status: string }) {
  const cls = "shrink-0";
  if (["PAID", "DELIVERED", "COMPLETED"].includes(status)) {
    return (
      <CheckCircle2
        size={18}
        className={`${cls} text-status-success`}
        aria-hidden="true"
      />
    );
  }
  if (["EXPIRED", "FAILED", "DISPUTED"].includes(status)) {
    return status === "FAILED" ? (
      <XCircle
        size={18}
        className={`${cls} text-status-error`}
        aria-hidden="true"
      />
    ) : (
      <AlertTriangle
        size={18}
        className={`${cls} text-status-warning`}
        aria-hidden="true"
      />
    );
  }
  return (
    <Clock
      size={18}
      className={`${cls} text-status-warning`}
      aria-hidden="true"
    />
  );
}

function formatDate(iso: string, dateLocale: string) {
  return new Date(iso).toLocaleString(dateLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type OrderResult =
  | { found: true; order: InvoiceStatusResponse }
  | { found: false; message: string };

function ResultCard({
  result,
  lang,
}: {
  result: OrderResult;
  lang: "id" | "en";
}) {
  const copy = COPY[lang];

  if (!result.found) {
    return (
      <div
        role="alert"
        className="rounded-card border border-status-error/30 bg-red-50 p-5 flex flex-col gap-2"
      >
        <p className="font-semibold text-status-error flex items-center gap-2">
          <XCircle size={16} aria-hidden="true" />
          {result.message}
        </p>
      </div>
    );
  }

  const { order } = result;
  const statusMeta = STATUS_LABELS[lang][order.status] ?? {
    label: order.status,
    variant: "neutral" as const,
  };
  const canSeeDetail = ["DELIVERED", "COMPLETED", "DISPUTED"].includes(
    order.status
  );

  return (
    <div
      role="region"
      aria-label={`Hasil pencarian invoice ${order.invoiceNo}`}
      className="rounded-card border border-surface-border bg-surface-card shadow-card p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <StatusIcon status={order.status} />
            <p
              className="font-mono text-sm font-semibold text-text-primary tracking-wide"
              aria-label={`Nomor invoice ${order.invoiceNo}`}
            >
              {order.invoiceNo}
            </p>
          </div>
          <p className="text-xs text-text-secondary">
            {copy.lastUpdated}: {formatDate(order.updatedAt, copy.dateLocale)}
          </p>
        </div>
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
      </div>

      <ul className="flex flex-col gap-1.5" role="list">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-2 text-sm">
            <span className="text-text-primary line-clamp-1">
              {item.productName}{" "}
              <span className="text-text-secondary">
                ({item.variantName} x{item.qty})
              </span>
            </span>
            <span className="shrink-0 font-medium text-text-primary">
              {formatRupiah(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="border-t border-surface-border pt-3 flex flex-col gap-1.5 text-sm">
        {order.discount > 0 && (
          <div className="flex justify-between text-status-success">
            <dt>{copy.discount}</dt>
            <dd>-{formatRupiah(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between font-bold text-text-primary">
          <dt>{copy.total}</dt>
          <dd className="text-brand-700">{formatRupiah(order.total)}</dd>
        </div>
      </dl>

      {canSeeDetail ? (
        <Link
          href={`/pesanan/${order.invoiceNo}`}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 active:bg-brand-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2"
        >
          {copy.seeCode}
        </Link>
      ) : (
        <Link
          href={`/pembayaran/${order.invoiceNo}`}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn border border-brand-700 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2"
        >
          {copy.seePayment}
        </Link>
      )}
    </div>
  );
}

export default function CekInvoicePage() {
  const locale = useLocale();
  const lang: "id" | "en" = locale === "en" ? "en" : "id";
  const copy = COPY[lang];

  const invoiceSchema = z.object({
    invoiceNo: z
      .string()
      .min(1, copy.invoiceRequired)
      .regex(/^LG-\d{6}-[A-Z0-9]{6}$/i, copy.invoiceInvalid),
  });
  type InvoiceForm = z.infer<typeof invoiceSchema>;

  const [result, setResult] = useState<OrderResult | null>(null);
  const [searching, setSearching] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InvoiceForm>({ resolver: zodResolver(invoiceSchema) });

  const onSubmit = async (data: InvoiceForm) => {
    setSearching(true);
    try {
      const order = await getInvoiceStatus(
        data.invoiceNo.trim().toUpperCase()
      );
      setResult({ found: true, order });
    } catch (err: any) {
      const rawMsg = String(err?.body?.message ?? "");
      if (err?.status === 429 || rawMsg.includes("ThrottlerException")) {
        setResult({ found: false, message: copy.rateLimitMsg });
      } else {
        setResult({
          found: false,
          message: rawMsg || copy.notFoundTitle,
        });
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="mx-auto max-w-screen-sm px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <span
          className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 mb-3"
          aria-hidden="true"
        >
          <Receipt size={28} className="text-brand-700" />
        </span>
        <h1 className="text-2xl font-bold text-text-primary">{copy.title}</h1>
        <p className="mt-2 text-sm text-text-secondary">{copy.subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Input
          label={copy.invoiceLabel}
          placeholder="LG-261203-A7K9Q2"
          hint={copy.invoiceHint}
          error={errors.invoiceNo?.message}
          className="font-mono"
          autoComplete="off"
          spellCheck={false}
          {...register("invoiceNo", {
            setValueAs: (v: string) => v.trim().toUpperCase(),
          })}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={searching}
        >
          <Search size={16} aria-hidden="true" />
          {searching ? copy.submitBusy : copy.submitIdle}
        </Button>
      </form>

      {result !== null && (
        <div className="mt-6" aria-live="polite" aria-atomic="true">
          <ResultCard result={result} lang={lang} />
        </div>
      )}
    </div>
  );
}
