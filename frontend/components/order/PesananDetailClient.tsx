"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import {
  getOrderDelivery,
  type OrderDeliveryResponse,
} from "@/lib/api";
import { DeliveredCodeCard } from "@/components/order/DeliveredCodeCard";
import { OrderActions } from "@/components/order/OrderActions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  RefreshCw,
} from "lucide-react";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "warning" | "success" | "error" | "neutral" }
> = {
  DELIVERED: { label: "Kode Terkirim", variant: "success" },
  COMPLETED: { label: "Selesai", variant: "success" },
  PAID: { label: "Diproses", variant: "warning" },
  DISPUTED: { label: "Dalam Sengketa", variant: "warning" },
  REFUNDED: { label: "Dikembalikan (Refund)", variant: "error" },
};

export function PesananDetailClient({ invoice }: { invoice: string }) {
  const searchParams = useSearchParams();
  const queryToken = searchParams.get("token") ?? "";

  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [tokenResolved, setTokenResolved] = useState(false);

  const [order, setOrder] = useState<OrderDeliveryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let resolved = queryToken;
    if (!resolved) {
      try {
        resolved =
          localStorage.getItem(`lootgim-order-token-${invoice}`) ?? "";
      } catch {
        resolved = "";
      }
    } else {
      try {
        localStorage.setItem(`lootgim-order-token-${invoice}`, resolved);
      } catch {
        // Ignore
      }
    }
    setToken(resolved);
    setTokenInput(resolved);
    setTokenResolved(true);
  }, [invoice, queryToken]);

  const loadDelivery = useCallback(async () => {
    if (!tokenResolved) return;
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await getOrderDelivery(invoice, token);
      setOrder(res);
    } catch (err: any) {
      setOrder(null);
      setErrorMsg(
        err?.body?.message ?? "Gagal memuat kode pesanan. Periksa token akses Anda."
      );
    } finally {
      setLoading(false);
    }
  }, [invoice, token, tokenResolved]);

  useEffect(() => {
    loadDelivery();
  }, [loadDelivery]);

  const handleApplyToken = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(`lootgim-order-token-${invoice}`, trimmed);
    } catch {
      // Ignore
    }
    setToken(trimmed);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-screen-md px-4 py-8 sm:px-6">
        <div
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-4"
          aria-busy="true"
        >
          <p className="text-sm text-text-secondary">
            Memuat detail pesanan dan kode digital...
          </p>
          <div className="h-24 rounded-btn bg-surface-bg animate-pulse" />
          <div className="h-32 rounded-btn bg-surface-bg animate-pulse" />
        </div>
      </div>
    );
  }

  if (!token || errorMsg || !order) {
    return (
      <div className="mx-auto max-w-screen-sm px-4 py-10 sm:px-6 space-y-6">
        <Link
          href="/cek-invoice"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke Cek Invoice
        </Link>

        <div className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-brand-700">
            <KeyRound size={20} aria-hidden="true" />
            <h1 className="text-lg font-bold text-text-primary">
              Akses Kode Pesanan {invoice}
            </h1>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-btn border border-status-error/30 bg-red-50/70 p-3 flex items-start gap-2 text-xs text-status-error"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <p className="text-xs text-text-secondary leading-relaxed">
            Masukkan token akses pesanan yang dikirimkan ke email Anda atau buka halaman ini dari browser yang sama saat checkout.
          </p>

          <form onSubmit={handleApplyToken} className="space-y-3">
            <Input
              label="Token Akses Pesanan"
              placeholder="Tempel token akses pesanan..."
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" variant="primary" fullWidth>
                Buka Kode Produk
              </Button>
              {token && (
                <Button type="button" variant="secondary" onClick={loadDelivery}>
                  <RefreshCw size={15} aria-hidden="true" />
                  Ulangi
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  const statusMeta = STATUS_MAP[order.status] ?? {
    label: order.status,
    variant: "neutral" as const,
  };

  return (
    <div className="mx-auto max-w-screen-md px-4 py-8 sm:px-6">
      <Link
        href="/cek-invoice"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 mb-6 cursor-pointer"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Cek Invoice
      </Link>

      <div className="flex flex-col gap-6">
        <section
          aria-labelledby="order-details-title"
          className="rounded-card border border-surface-border bg-surface-card shadow-card p-6 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-4">
            <div>
              <span className="text-xs text-text-secondary uppercase tracking-wider font-semibold">
                Nomor Invoice
              </span>
              <h1
                id="order-details-title"
                className="font-mono text-lg font-bold text-text-primary mt-0.5"
              >
                {order.invoiceNo}
              </h1>
              <p className="text-xs text-text-secondary mt-1">
                Dipesan oleh{" "}
                <span className="font-medium text-text-primary">
                  {order.buyerName}
                </span>{" "}
                ({order.buyerEmail})
              </p>
            </div>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>

          {/* Delivery codes */}
          <div>
            <h2 className="text-sm font-bold text-text-primary mb-3">
              Kode Produk Digital
            </h2>
            <div className="flex flex-col gap-3">
              {order.items.map((item) =>
                item.codes.length > 0 ? (
                  item.codes.map((code, idx) => (
                    <DeliveredCodeCard
                      key={`${item.id}-${idx}`}
                      productName={
                        item.codes.length > 1
                          ? `${item.productName} (#${idx + 1})`
                          : item.productName
                      }
                      variantName={item.variantName}
                      code={code}
                      warrantyUntil={item.warrantyUntil ?? undefined}
                    />
                  ))
                ) : (
                  <DeliveredCodeCard
                    key={item.id}
                    productName={item.productName}
                    variantName={item.variantName}
                    warrantyUntil={item.warrantyUntil ?? undefined}
                  />
                )
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-surface-border">
            <OrderActions
              invoiceNo={order.invoiceNo}
              token={token}
              status={order.status}
              items={order.items}
              onStatusChanged={loadDelivery}
            />
          </div>
        </section>

        {/* Warranty info card */}
        <div className="rounded-card border border-surface-border bg-surface-card p-4 flex items-start gap-3">
          <ShieldCheck
            size={20}
            className="text-brand-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs text-text-secondary leading-relaxed">
            <strong className="text-text-primary block font-medium mb-0.5">
              Garansi Perlindungan LootGim
            </strong>
            Dana ditahan aman di escrow sampai pesanan selesai. Jika produk sudah diterima dan berfungsi dengan baik, klik tombol Pesanan Diterima.
          </div>
        </div>
      </div>
    </div>
  );
}
