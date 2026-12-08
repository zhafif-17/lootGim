"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Search, X, ShoppingBag, MessageSquare } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DUMMY_ORDERS, type DummyOrder } from "@/lib/dummy-data";
import { formatRupiah, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

type OrderTabKey = "unpaid" | "processing" | "shipped" | "completed" | "cancelled";

interface OrderTab {
  key: OrderTabKey;
  label: string;
  statuses: DummyOrder["status"][];
  emptyTitle: string;
  emptyDescription: string;
}

const ORDER_TABS: OrderTab[] = [
  {
    key: "unpaid",
    label: "Menunggu bayar",
    statuses: ["PENDING_PAYMENT"],
    emptyTitle: "Belum ada pesanan",
    emptyDescription:
      "Pesanan yang menunggu pembayaran akan muncul di sini. Mulai dari produk yang paling dicari minggu ini.",
  },
  {
    key: "processing",
    label: "Diproses",
    statuses: ["PAID"],
    emptyTitle: "Belum ada pesanan",
    emptyDescription:
      "Pesanan yang sedang diproses oleh penjual akan muncul di sini.",
  },
  {
    key: "shipped",
    label: "Dikirim",
    statuses: ["DELIVERED"],
    emptyTitle: "Belum ada pesanan",
    emptyDescription:
      "Pesanan dengan kode produk yang sudah dikirim akan muncul di sini.",
  },
  {
    key: "completed",
    label: "Selesai",
    statuses: ["COMPLETED"],
    emptyTitle: "Belum ada pesanan",
    emptyDescription:
      "Riwayat pesanan yang sudah selesai akan muncul di sini.",
  },
  {
    key: "cancelled",
    label: "Dibatalkan",
    statuses: ["EXPIRED", "FAILED", "REFUNDED"],
    emptyTitle: "Belum ada pesanan",
    emptyDescription:
      "Pesanan yang dibatalkan, kedaluwarsa, atau dikembalikan dananya akan muncul di sini.",
  },
];

const STATUS_BADGE: Record<
  DummyOrder["status"],
  { label: string; variant: "warning" | "success" | "error" | "info" | "neutral" }
> = {
  PENDING_PAYMENT: { label: "Menunggu bayar", variant: "warning" },
  PAID: { label: "Diproses", variant: "info" },
  DELIVERED: { label: "Dikirim", variant: "success" },
  COMPLETED: { label: "Selesai", variant: "success" },
  EXPIRED: { label: "Kedaluwarsa", variant: "warning" },
  FAILED: { label: "Dibatalkan", variant: "error" },
  REFUNDED: { label: "Dikembalikan", variant: "info" },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function OrderListCard({ order }: { order: DummyOrder }) {
  const statusMeta = STATUS_BADGE[order.status] ?? {
    label: order.status,
    variant: "neutral" as const,
  };
  const canSeeCode = order.status === "DELIVERED" || order.status === "COMPLETED";

  return (
    <article className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
        <div className="min-w-0">
          <p className="font-mono text-xs sm:text-sm font-semibold text-text-primary truncate">
            {order.invoiceNo}
          </p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {formatDate(order.createdAt)}
          </p>
        </div>
        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
      </div>

      <ul className="flex flex-col gap-2" role="list">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-text-primary line-clamp-1">
                {item.productName}
              </p>
              <p className="text-xs text-text-secondary">
                {item.variantName} x {item.qty}
              </p>
            </div>
            <span className="shrink-0 font-medium text-text-primary">
              {formatRupiah(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3">
        <div>
          <span className="text-xs text-text-secondary block">Total bayar</span>
          <span className="text-sm sm:text-base font-bold text-brand-700">
            {formatRupiah(order.total)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/chat/dummy-order-${order.id}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-btn border border-surface-border px-3 text-xs sm:text-sm font-medium text-text-primary hover:bg-surface-bg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            <MessageSquare size={14} aria-hidden="true" />
            Chat
          </Link>

          <Link
            href={canSeeCode ? `/pesanan/${order.invoiceNo}` : `/pembayaran/${order.invoiceNo}`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-btn bg-brand-700 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-brand-800 active:bg-brand-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            {canSeeCode ? "Lihat kode" : "Bayar"}
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function PesananIndexPage() {
  const [activeTab, setActiveTab] = useState<OrderTabKey>("unpaid");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const tabCounts = useMemo(() => {
    const counts: Record<OrderTabKey, number> = {
      unpaid: 0,
      processing: 0,
      shipped: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const order of DUMMY_ORDERS) {
      const matchedTab = ORDER_TABS.find((tab) => tab.statuses.includes(order.status));
      if (matchedTab) counts[matchedTab.key] += 1;
    }
    return counts;
  }, []);

  const currentTab = ORDER_TABS.find((t) => t.key === activeTab) ?? ORDER_TABS[0];

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DUMMY_ORDERS.filter((order) => {
      if (!currentTab.statuses.includes(order.status)) return false;
      if (!q) return true;
      const inInvoice = order.invoiceNo.toLowerCase().includes(q);
      const inItems = order.items.some((item) =>
        item.productName.toLowerCase().includes(q)
      );
      return inInvoice || inItems;
    });
  }, [currentTab, query]);

  return (
    <div className="mx-auto max-w-screen-md">
      {/* Top title & search */}
      <div className="bg-surface-card border-b border-surface-border">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <h1 className="text-lg sm:text-xl font-bold text-text-primary">
            Pesanan saya
          </h1>
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setQuery("");
                return !prev;
              });
            }}
            aria-label={searchOpen ? "Tutup pencarian pesanan" : "Cari pesanan"}
            aria-expanded={searchOpen}
            className="flex h-11 w-11 items-center justify-center rounded-btn text-text-primary hover:bg-surface-bg active:bg-surface-border/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            {searchOpen ? <X size={20} aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
          </button>
        </div>

        {/* Expandable search bar */}
        {searchOpen && (
          <div className="px-4 pb-3 sm:px-6">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama produk atau nomor invoice..."
                  aria-label="Cari nama produk atau nomor invoice"
                  className="h-11 w-full rounded-input border border-surface-border bg-surface-bg pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                />
              </div>
              <Link
                href="/cek-invoice"
                className="inline-flex h-11 shrink-0 items-center rounded-btn border border-surface-border bg-surface-card px-3 text-xs font-medium text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer"
              >
                Cek Invoice
              </Link>
            </div>
          </div>
        )}

        {/* Horizontal scrollable status tabs */}
        <div
          role="tablist"
          aria-label="Status pesanan"
          className="flex items-center overflow-x-auto px-2 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {ORDER_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            const count = tabCounts[tab.key];

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`tab-${tab.key}`}
                aria-selected={isActive}
                aria-controls={`panel-${tab.key}`}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "relative shrink-0 whitespace-nowrap flex min-h-[44px] items-center gap-1.5 px-3.5 text-sm transition-colors cursor-pointer",
                  "border-b-2 focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:-outline-offset-2",
                  isActive
                    ? "border-brand-700 font-semibold text-brand-700"
                    : "border-transparent font-medium text-text-secondary hover:text-text-primary"
                )}
              >
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={cn(
                      "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold leading-none",
                      isActive
                        ? "bg-brand-100 text-brand-800"
                        : "bg-surface-bg text-text-secondary border border-surface-border"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div
        role="tabpanel"
        id={`panel-${currentTab.key}`}
        aria-labelledby={`tab-${currentTab.key}`}
        className="px-4 py-6 sm:px-6"
      >
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <h2 className="text-lg font-bold text-text-primary">
              {query.trim() ? "Pesanan tidak ditemukan" : currentTab.emptyTitle}
            </h2>
            <p className="mt-2 max-w-sm text-sm text-text-secondary leading-relaxed">
              {query.trim()
                ? `Tidak ada pesanan pada tab ${currentTab.label} untuk kata kunci "${query.trim()}".`
                : currentTab.emptyDescription}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {query.trim() ? (
                <Button variant="secondary" size="md" onClick={() => setQuery("")}>
                  Reset pencarian
                </Button>
              ) : (
                <Link
                  href="/katalog"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 active:bg-brand-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2"
                >
                  <ShoppingBag size={16} aria-hidden="true" />
                  Mulai belanja
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredOrders.map((order) => (
              <OrderListCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
