"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  AlertCircle,
  MessageSquare,
  Zap,
  Megaphone,
  Wallet,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  Store,
  Camera,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const SELLER_NAV_ITEMS = [
  { href: "/penjual", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/penjual/produk", label: "Produk & Stok", icon: Package },
  { href: "/penjual/pesanan", label: "Pesanan Masuk", icon: ShoppingBag },
  { href: "/penjual/klaim", label: "Klaim Garansi", icon: AlertCircle },
  { href: "/penjual/chat", label: "Pesan Chat", icon: MessageSquare },
  { href: "/penjual/flash-sale", label: "Flash Sale", icon: Zap },
  { href: "/penjual/iklan", label: "Iklan Sponsor", icon: Megaphone },
  { href: "/penjual/penarikan", label: "Penarikan Saldo", icon: Wallet },
  { href: "/penjual/verifikasi", label: "Verifikasi Toko", icon: ShieldCheck },
];

function SellerAvatarProfile() {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("lootgim_seller_avatar");
      if (saved) setAvatarUrl(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Hanya file gambar yang didukung.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setAvatarUrl(result);
        try {
          localStorage.setItem("lootgim_seller_avatar", result);
        } catch {
          // Ignore storage quota
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-4 border-b border-surface-border">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png, image/jpeg, image/webp"
        className="hidden"
        onChange={handleAvatarChange}
        aria-label="Unggah foto profil toko"
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="relative group h-12 w-12 rounded-xl border border-surface-border overflow-hidden bg-brand-50 shrink-0 focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer shadow-xs"
          title="Klik untuk ganti foto profil toko"
        >
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt="Foto Profil Toko"
              fill
              sizes="48px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-brand-700 text-white font-bold text-base">
              LG
            </div>
          )}
          <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera size={16} className="text-white" />
          </div>
        </button>

        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Akun Toko
          </span>
          <span className="text-sm font-bold text-text-primary truncate">
            Gudang Akun
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-[11px] text-brand-700 font-medium hover:underline text-left cursor-pointer"
          >
            Ganti Foto
          </button>
        </div>
      </div>
    </div>
  );
}

function SellerNavContent({
  onNavigate,
  showPublicStoreLink = false,
}: {
  onNavigate?: () => void;
  showPublicStoreLink?: boolean;
}) {
  const pathname = usePathname();

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <SellerAvatarProfile />
        <nav className="p-4 space-y-1" aria-label="Navigasi Penjual">
          {SELLER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/penjual" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-btn px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer",
                  isActive
                    ? "bg-brand-50 text-brand-700 font-semibold"
                    : "text-text-secondary hover:bg-surface-bg hover:text-text-primary",
                )}
              >
                <Icon
                  size={18}
                  className={
                    isActive ? "text-brand-700" : "text-text-secondary"
                  }
                  aria-hidden="true"
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-surface-border space-y-1">
        {showPublicStoreLink && (
          <Link
            href="/toko/gudang-akun-nusantara"
            target="_blank"
            onClick={onNavigate}
            className="flex sm:hidden min-h-[44px] items-center gap-3 rounded-btn px-3.5 py-2 text-sm font-medium text-text-primary hover:bg-surface-bg transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            <Store size={18} aria-hidden="true" />
            Lihat Toko Publik
          </Link>
        )}
        <Link
          href="/masuk"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center gap-3 rounded-btn px-3.5 py-2 text-sm font-medium text-status-error hover:bg-red-50 transition-colors focus-visible:outline-2 focus-visible:outline-status-error cursor-pointer"
        >
          <LogOut size={18} aria-hidden="true" />
          Keluar
        </Link>
      </div>
    </>
  );
}

export function SellerSidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-surface-border bg-surface-card flex flex-col justify-between sticky top-0 h-dvh">
      <SellerNavContent />
    </aside>
  );
}

export function SellerLayoutShell({ children }: { children: React.ReactNode }) {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const closeMenu = () => setMobileMenuOpen(false);

  // Close drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close on Escape and return focus
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [mobileMenuOpen]);

  // Lock background scroll while sidebar drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-surface-bg flex">
      {/* Desktop full-height sidebar */}
      {desktopSidebarOpen && (
        <div className="hidden lg:block shrink-0">
          <SellerSidebar />
        </div>
      )}

      {/* Right column: Header + Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 border-b border-surface-border bg-surface-card/95 backdrop-blur-sm">
          <div className="w-full flex h-16 items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                ref={toggleRef}
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-expanded={mobileMenuOpen}
                aria-controls="seller-mobile-sidebar"
                className="lg:hidden flex h-11 w-11 items-center justify-center rounded-btn text-text-secondary hover:bg-surface-bg hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
                aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
              >
                {mobileMenuOpen ? (
                  <X size={20} aria-hidden="true" />
                ) : (
                  <Menu size={20} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setDesktopSidebarOpen((o) => !o)}
                aria-expanded={desktopSidebarOpen}
                aria-label={desktopSidebarOpen ? "Tutup sidebar" : "Buka sidebar"}
                className="hidden lg:flex h-9 w-9 items-center justify-center rounded-btn text-text-secondary hover:bg-surface-bg hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
              >
                {desktopSidebarOpen ? (
                  <PanelLeftClose size={18} aria-hidden="true" />
                ) : (
                  <PanelLeftOpen size={18} aria-hidden="true" />
                )}
              </button>

              <Link
                href="/penjual"
                className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-brand-700 rounded"
              >
                <span className="text-base font-bold text-text-primary leading-tight">
                  Dashboard
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/toko/gudang-akun-nusantara"
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-btn border border-surface-border bg-surface-card px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-bg transition-colors"
              >
                <Store size={14} aria-hidden="true" />
                Lihat Toko Publik
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile sidebar drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 transition-opacity"
            aria-hidden="true"
            onClick={closeMenu}
          />

          <aside
            id="seller-mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi penjual"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-surface-border bg-surface-card shadow-lg pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex h-16 items-center justify-between border-b border-surface-border px-4 shrink-0">
              <span className="text-base font-bold text-text-primary">
                Dashboard
              </span>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  toggleRef.current?.focus();
                }}
                aria-label="Tutup menu"
                className="flex h-11 w-11 items-center justify-center rounded-btn text-text-secondary hover:bg-surface-bg hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <SellerNavContent onNavigate={closeMenu} showPublicStoreLink />
          </aside>
        </div>
      )}
    </div>
  );
}
