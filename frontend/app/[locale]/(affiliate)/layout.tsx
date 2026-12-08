"use client";

import { Link } from "@/i18n/navigation";
import { TrendingUp, LogOut, Home } from "lucide-react";

export function AffiliateHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-surface-border bg-surface-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-screen-xl items-center justify-between px-4 sm:px-6">
        <Link href="/affiliate" className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-700 rounded">
          <span className="flex h-9 w-9 items-center justify-center rounded-btn bg-brand-700 text-white font-bold text-base">
            LG
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-text-primary leading-tight flex items-center gap-1.5">
              Mitra Affiliate
            </span>
            <span className="text-[11px] text-text-secondary leading-none">
              Kreator Kopi Digital
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-btn border border-surface-border bg-surface-card px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-bg transition-colors"
          >
            <Home size={14} />
            <span className="hidden sm:inline">Beranda</span>
          </Link>
          <Link
            href="/masuk"
            className="inline-flex items-center gap-1 rounded-btn px-2.5 py-1.5 text-xs font-medium text-status-error hover:bg-red-50 transition-colors"
            title="Keluar"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Keluar</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function AffiliateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface-bg flex flex-col">
      <AffiliateHeader />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-screen-xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}

