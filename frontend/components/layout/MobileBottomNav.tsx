"use client";

import { Home, LayoutGrid, Receipt, MessageCircle, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const BOTTOM_NAV_ITEMS = [
  {
    href: "/",
    label: "Beranda",
    icon: Home,
    match: (pathname: string) => pathname === "/",
  },
  {
    href: "/katalog",
    label: "Kategori",
    icon: LayoutGrid,
    match: (pathname: string) =>
      pathname === "/katalog" ||
      pathname.startsWith("/katalog/") ||
      pathname.startsWith("/produk/"),
  },
  {
    href: "/pesanan",
    label: "Pesanan",
    icon: Receipt,
    match: (pathname: string) =>
      pathname === "/pesanan" ||
      pathname.startsWith("/pesanan/") ||
      pathname === "/cek-invoice" ||
      pathname.startsWith("/pembayaran/"),
  },
  {
    href: "/chat/bantuan",
    label: "Chat",
    icon: MessageCircle,
    match: (pathname: string) => pathname.startsWith("/chat/"),
  },
  {
    href: "/masuk",
    label: "Akun",
    icon: User,
    match: (pathname: string) =>
      pathname === "/masuk" || pathname.startsWith("/daftar/"),
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-surface-card shadow-[0_-1px_4px_rgba(0,0,0,0.04)] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-16 grid-cols-5 items-stretch" role="list">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.match(pathname);

          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] w-full flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none transition-colors duration-150 cursor-pointer",
                  "active:bg-brand-50/70 focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:-outline-offset-2",
                  isActive
                    ? "font-semibold text-brand-700"
                    : "font-medium text-text-secondary hover:text-text-primary"
                )}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
