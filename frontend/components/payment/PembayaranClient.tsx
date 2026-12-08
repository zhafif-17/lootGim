"use client";

import { useEffect, useState, useCallback } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import {
  getPublicOrderStatus,
  type PublicOrderStatusResponse,
} from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { CopyInvoice } from "@/components/payment/CopyInvoice";
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

interface StatusConfig {
  icon: React.ElementType;
  badgeVariant: "warning" | "success" | "error" | "neutral";
  label: string;
  heading: string;
  description: string;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  PENDING_PAYMENT: {
    icon: Clock,
    badgeVariant: "warning",
    label: "Menunggu Pembayaran",
    heading: "Selesaikan pembayaranmu",
    description:
      "Pesanan akan dibatalkan otomatis jika pembayaran tidak diterima dalam 24 jam.",
  },
  PAID: {
    icon: CheckCircle2,
    badgeVariant: "success",
    label: "Pembayaran Berhasil",
    heading: "Pembayaran berhasil",
    description:
      "Kode produk sedang disiapkan dan dikirimkan ke halaman pesananmu.",
  },
  DELIVERED: {
    icon: CheckCircle2,
    badgeVariant: "success",
    label: "Kode Terkirim",
    heading: "Kode produk sudah dikirim",
    description:
      "Buka halaman pesanan untuk melihat dan menyalin kode produk digitalmu.",
  },
  COMPLETED: {
    icon: CheckCircle2,
    badgeVariant: "success",
    label: "Selesai",
    heading: "Transaksi selesai",
    description: "Terima kasih sudah berbelanja di LootGim.",
  },
  EXPIRED: {
    icon: AlertTriangle,
    badgeVariant: "warning",
    label: "Kedaluwarsa",
    heading: "Waktu pembayaran habis",
    description:
      "Pesanan ini otomatis dibatalkan dan stok dilepas kembali. Silakan buat pesanan baru.",
  },
  FAILED: {
    icon: XCircle,
    badgeVariant: "error",
    label: "Gagal",
    heading: "Pembayaran gagal",
    description:
      "Pembayaran tidak berhasil diproses dan stok dilepas kembali. Silakan coba lagi.",
  },
};

export function PembayaranClient({ invoice }: { invoice: string }) {
  const { toast } = useToast();
  const router = useRouter();
  const [order, setOrder] = useState<PublicOrderStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [openingSnap, setOpeningSnap] = useState(false);
  const [savedToken, setSavedToken] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await getPublicOrderStatus(invoice);
      setOrder(res);
      return res;
    } catch (err: any) {
      setErrorMsg(err?.body?.message ?? "Pesanan tidak ditemukan.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [invoice]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let tok: string | null = null;
      try {
        tok = localStorage.getItem(`lootgim-order-token-${invoice}`);
        if (tok && !cancelled) setSavedToken(tok);
      } catch {
        // Ignore storage error
      }

      const res = await loadOrder();
      if (cancelled || !res) return;

      const isFromMidtransCallback =
        typeof window !== "undefined" &&
        (window.location.search.includes("transaction_status=") ||
          window.location.search.includes("order_id="));

      if (
        isFromMidtransCallback &&
        ["PAID", "DELIVERED", "COMPLETED"].includes(res.status) &&
        tok
      ) {
        router.push(
          `/pesanan/${res.invoiceNo}?token=${encodeURIComponent(tok)}` as Parameters<
            typeof router.push
          >[0],
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invoice, loadOrder, router]);

  const midtransClientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "";
  const snapScriptUrl =
    process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ||
    "https://app.sandbox.midtrans.com/snap/snap.js";
  const hasValidClientKey =
    Boolean(midtransClientKey) && !midtransClientKey.includes("xxxxxxxx");
  const canOpenMidtransSnap =
    Boolean(order?.snapToken) && hasValidClientKey;

  const openMidtransSnap = useCallback(
    (snapToken: string) => {
      const win = window as Window & {
        snap?: {
          pay: (
            token: string,
            callbacks: {
              onSuccess?: () => void;
              onPending?: () => void;
              onError?: () => void;
              onClose?: () => void;
            },
          ) => void;
        };
      };

      const launchSnap = () => {
        setOpeningSnap(false);
        win.snap?.pay(snapToken, {
          onSuccess: async () => {
            toast("Pembayaran diproses, memeriksa status pesanan...", "success");
            let updated = await loadOrder();
            if (updated?.status === "PENDING_PAYMENT") {
              await new Promise((r) => setTimeout(r, 1200));
              updated = await loadOrder();
            }
            let tokenToUse = savedToken;
            if (!tokenToUse) {
              try {
                tokenToUse = localStorage.getItem(
                  `lootgim-order-token-${invoice}`,
                );
              } catch {
                // Ignore storage error
              }
            }
            if (
              updated &&
              ["PAID", "DELIVERED", "COMPLETED"].includes(updated.status) &&
              tokenToUse
            ) {
              router.push(
                `/pesanan/${updated.invoiceNo}?token=${encodeURIComponent(tokenToUse)}` as Parameters<
                  typeof router.push
                >[0],
              );
            }
          },
          onPending: () => {
            toast("Menunggu penyelesaian pembayaran di Midtrans.", "info");
            loadOrder();
          },
          onError: () => {
            toast("Pembayaran gagal diproses.", "error");
            loadOrder();
          },
          onClose: () => {
            setOpeningSnap(false);
            loadOrder();
          },
        });
      };

      setOpeningSnap(true);
      if (win.snap) {
        launchSnap();
        return;
      }

      const existingScript = document.querySelector<HTMLScriptElement>(
        `script[src="${snapScriptUrl}"]`,
      );
      if (existingScript) {
        if (existingScript.dataset.loaded === "true") {
          launchSnap();
        } else {
          existingScript.addEventListener("load", launchSnap, { once: true });
        }
        return;
      }

      const script = document.createElement("script");
      script.src = snapScriptUrl;
      script.setAttribute("data-client-key", midtransClientKey);
      script.async = true;
      script.onload = () => {
        script.dataset.loaded = "true";
        launchSnap();
      };
      script.onerror = () => {
        setOpeningSnap(false);
        toast("Gagal memuat jendela pembayaran Midtrans.", "error");
      };
      document.body.appendChild(script);
    },
    [loadOrder, midtransClientKey, router, savedToken, snapScriptUrl, toast],
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-screen-md px-4 py-10 sm:px-6">
        <div
          className="rounded-card border border-surface-border bg-surface-card p-6 sm:p-8 space-y-4"
          aria-busy="true"
        >
          <p className="text-sm text-text-secondary">Memuat status pembayaran...</p>
          <div className="h-24 rounded-btn bg-surface-bg animate-pulse" />
          <div className="h-32 rounded-btn bg-surface-bg animate-pulse" />
        </div>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="mx-auto max-w-screen-md px-4 py-10 sm:px-6">
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/60 p-6 text-center space-y-3"
        >
          <AlertCircle
            size={28}
            className="text-status-error mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">
            {errorMsg ?? "Pesanan tidak ditemukan."}
          </p>
          <div className="flex justify-center gap-2">
            <Button type="button" variant="secondary" onClick={loadOrder}>
              <RefreshCw size={15} aria-hidden="true" />
              Muat Ulang
            </Button>
            <Link
              href="/cek-invoice"
              className="inline-flex min-h-[44px] items-center rounded-btn bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors cursor-pointer"
            >
              Cek Invoice
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rawStatus = order.status;
  const config = STATUS_CONFIG[rawStatus] ?? STATUS_CONFIG["PENDING_PAYMENT"];
  const StatusIcon = config.icon;
  const isPending = rawStatus === "PENDING_PAYMENT";
  const isSuccess = ["PAID", "DELIVERED", "COMPLETED"].includes(rawStatus);
  const isFailed = ["EXPIRED", "FAILED"].includes(rawStatus);
  const deliveryHref = savedToken
    ? `/pesanan/${order.invoiceNo}?token=${encodeURIComponent(savedToken)}`
    : `/pesanan/${order.invoiceNo}`;
  const handleContinuePayment = () => {
    if (order.snapRedirectUrl) {
      window.location.href = order.snapRedirectUrl;
      return;
    }
    if (order.snapToken && hasValidClientKey) {
      openMidtransSnap(order.snapToken);
      return;
    }
    loadOrder();
  };

  return (
    <div className="mx-auto max-w-screen-md px-4 py-10 sm:px-6">
      <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-6 sm:p-8">
        {/* Icon + heading */}
        <div className="flex flex-col items-center text-center gap-3 pb-5 border-b border-surface-border">
          <span
            className={
              isSuccess
                ? "text-status-success"
                : isFailed
                ? "text-status-error"
                : "text-status-warning"
            }
            aria-hidden="true"
          >
            <StatusIcon size={48} strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-xl font-bold text-text-primary">{config.heading}</h1>
            <p className="mt-1 text-sm text-text-secondary max-w-sm">
              {config.description}
            </p>
          </div>
          <Badge variant={config.badgeVariant}>{config.label}</Badge>
        </div>

        {/* Invoice number & summary */}
        <div className="mt-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 rounded-btn bg-surface-bg px-4 py-3 border border-surface-border">
            <div>
              <p className="text-xs text-text-secondary mb-0.5">Nomor Invoice</p>
              <p
                className="font-mono text-sm font-semibold text-text-primary tracking-wide"
                aria-label={`Nomor invoice ${order.invoiceNo}`}
              >
                {order.invoiceNo}
              </p>
            </div>
            <CopyInvoice invoice={order.invoiceNo} />
          </div>

          <dl className="rounded-btn border border-surface-border p-4 flex flex-col gap-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-text-secondary">Pembeli</dt>
              <dd className="font-medium text-text-primary text-right">
                {order.buyerName}
              </dd>
            </div>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2 text-xs">
                <dt className="text-text-secondary">
                  {item.productName} ({item.variantName}) x{item.qty}
                </dt>
                <dd className="font-medium text-text-primary">
                  {formatRupiah(item.lineTotal)}
                </dd>
              </div>
            ))}
            <div className="flex justify-between gap-2 pt-1 border-t border-surface-border">
              <dt className="text-text-secondary">Subtotal</dt>
              <dd className="font-medium text-text-primary">
                {formatRupiah(order.subtotal)}
              </dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between gap-2 text-status-success">
                <dt>Diskon</dt>
                <dd className="font-medium">-{formatRupiah(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-2 border-t border-surface-border pt-2 font-bold text-text-primary">
              <dt>Total tagihan</dt>
              <dd className="text-brand-700">{formatRupiah(order.total)}</dd>
            </div>
          </dl>

          {/* CTA buttons */}
          <div className="flex flex-col gap-2 mt-2">
            {isPending && (
              <>
                {order.snapRedirectUrl || canOpenMidtransSnap ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    loading={openingSnap}
                    onClick={handleContinuePayment}
                  >
                    <ExternalLink size={16} aria-hidden="true" />
                    Bayar Sekarang via Midtrans
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={loadOrder}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Cek Status Pembayaran
                </Button>
              </>
            )}
            {isSuccess && (
              <Link
                href={deliveryHref as Parameters<typeof Link>[0]["href"]}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn bg-brand-700 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-800 active:bg-brand-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2"
              >
                Lihat Kode Produk
              </Link>
            )}
            {isFailed && (
              <Link
                href="/katalog"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn border border-brand-700 px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2"
              >
                Kembali ke Katalog
              </Link>
            )}
            <Link
              href="/cek-invoice"
              className="text-center text-sm text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 rounded cursor-pointer py-1"
            >
              Cek status pesanan lain
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
