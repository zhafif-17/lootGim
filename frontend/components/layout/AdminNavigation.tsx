"use client";

import { useState, useRef, useEffect } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  ShieldAlert,
  Users,
  AlertTriangle,
  Percent,
  Layers,
  Landmark,
  Image,
  BookOpen,
  Zap,
  Menu,
  X,
  LogOut,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan Platform", icon: SlidersHorizontal },
  { href: "/admin/penjual", label: "Verifikasi Penjual", icon: Users },
  { href: "/admin/sengketa", label: "Resolusi Sengketa", icon: AlertTriangle },
  { href: "/admin/komisi", label: "Pengaturan Komisi", icon: Percent },
  { href: "/admin/moderasi", label: "Moderasi Produk", icon: Layers },
  { href: "/admin/keuangan", label: "Pencairan Dana", icon: Landmark },
  { href: "/admin/promosi", label: "Banner & Promo", icon: Image },
  { href: "/admin/flash-sale", label: "Kelola Flash Sale", icon: Zap },
  { href: "/admin/blog", label: "Manajemen Blog", icon: BookOpen },
];

function AdminNavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <nav className="p-4 space-y-1" aria-label="Navigasi Administrator">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href));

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

      <div className="p-4 border-t border-surface-border">
        <Link
          href="/masuk"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center gap-3 rounded-btn px-3.5 py-2 text-sm font-medium text-status-error hover:bg-red-50 transition-colors focus-visible:outline-2 focus-visible:outline-status-error cursor-pointer"
        >
          <LogOut size={18} aria-hidden="true" />
          Keluar Admin
        </Link>
      </div>
    </>
  );
}

export function AdminSidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-surface-border bg-surface-card flex flex-col justify-between sticky top-0 h-dvh">
      <div className="h-16 shrink-0 border-b border-surface-border px-4 flex items-center">
        <Link
          href="/admin"
          className="flex flex-col focus-visible:outline-2 focus-visible:outline-brand-700 rounded"
        >
          <span className="text-sm font-bold text-text-primary leading-tight">
            Administrator
          </span>
          <span className="text-[11px] text-text-secondary leading-none">
            LootGim Master Control
          </span>
        </Link>
      </div>
      <AdminNavContent />
    </aside>
  );
}

export function AdminLayoutShell({ children }: { children: React.ReactNode }) {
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
          <AdminSidebar />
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
                aria-controls="admin-mobile-sidebar"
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
                href="/admin"
                className="flex flex-col focus-visible:outline-2 focus-visible:outline-brand-700 rounded"
              >
                <span className="text-sm font-bold text-text-primary leading-tight">
                  Administrator
                </span>
                <span className="text-[11px] text-text-secondary leading-none lg:hidden">
                  LootGim Master Control
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden sm:inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-status-warning border border-amber-200">
                <ShieldAlert size={12} aria-hidden="true" />
                Superadmin
              </span>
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
            id="admin-mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi administrator"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-surface-border bg-surface-card shadow-lg pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex h-16 items-center justify-between border-b border-surface-border px-4 shrink-0">
              <span className="text-sm font-bold text-text-primary">
                Administrator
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

            <AdminNavContent onNavigate={closeMenu} />
          </aside>
        </div>
      )}
    </div>
  );
}
