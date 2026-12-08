"use client";

import { useState, useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { CartButton } from "./CartButton";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/katalog", key: "nav.catalog" },
  { href: "/topup", key: "nav.topup" },
  { href: "/leaderboard", key: "nav.leaderboard" },
  { href: "/blog", key: "nav.blog" },
  { href: "/cek-invoice", key: "nav.checkInvoice" },
] as const;

function NavLink({
  href,
  children,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "text-sm font-medium transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2 rounded",
        isActive
          ? "text-brand-700"
          : "text-text-secondary hover:text-text-primary"
      )}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

export function PublicHeader() {
  const t = useTranslations();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Close on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [mobileOpen]);

  // Close on outside click
  useEffect(() => {
    if (!mobileOpen) return;
    const handler = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMobileOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [mobileOpen]);

  const closeMenu = () => setMobileOpen(false);
  const pathname = usePathname();

  // Close drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock background scroll while mobile sidebar is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-surface-border bg-surface-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
          {/* Logo */}
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2 rounded"
            aria-label="LootGim — Halaman beranda"
          >
            <span className="text-lg font-bold text-brand-700 tracking-tight">
              LootGim
            </span>
          </Link>

          {/* Desktop nav */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-5 ml-4"
          >
            {NAV_LINKS.map(({ href, key }) => (
              <NavLink key={href} href={href}>
                {t(key)}
              </NavLink>
            ))}
          </nav>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Right side — desktop */}
          <div className="hidden md:flex items-center gap-1">
            <CartButton />
            <div className="mx-2 h-5 w-px bg-surface-border" aria-hidden="true" />
            <Link
              href="/masuk"
              className={cn(
                "inline-flex h-9 items-center rounded-btn px-3 text-sm font-medium cursor-pointer",
                "text-brand-700 border border-brand-700",
                "hover:bg-brand-50 active:bg-brand-100",
                "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
                "transition-colors duration-150"
              )}
            >
              {t("nav.login")}
            </Link>
          </div>

          {/* Right side — mobile */}
          <div className="flex md:hidden items-center gap-1">
            <CartButton />
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-sidebar"
              aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-btn cursor-pointer",
                "text-text-secondary hover:bg-surface-bg hover:text-text-primary",
                "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
                "transition-colors duration-150"
              )}
            >
              {mobileOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Menu size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 transition-opacity"
            aria-hidden="true"
            onClick={closeMenu}
          />

          {/* Sidebar panel */}
          <aside
            id="mobile-sidebar"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi mobile"
            className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-surface-border bg-surface-card shadow-lg pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex h-14 items-center justify-between border-b border-surface-border px-4">
              <span className="text-base font-bold text-brand-700 tracking-tight">
                LootGim
              </span>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  toggleRef.current?.focus();
                }}
                aria-label="Tutup menu"
                className="flex h-11 w-11 items-center justify-center rounded-btn text-text-secondary hover:bg-surface-bg hover:text-text-primary cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Navigasi mobile"
              className="flex-1 overflow-y-auto p-3 flex flex-col gap-1"
            >
              {NAV_LINKS.map(({ href, key }) => {
                const isActive = pathname === href || pathname.startsWith(href + "/");
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeMenu}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] items-center rounded-btn px-3.5 text-sm font-medium transition-colors duration-150 cursor-pointer",
                      "focus-visible:outline-2 focus-visible:outline-brand-700",
                      isActive
                        ? "bg-brand-50 font-semibold text-brand-700"
                        : "text-text-secondary hover:bg-surface-bg hover:text-text-primary"
                    )}
                  >
                    {t(key)}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-surface-border p-4">
              <Link
                href="/masuk"
                onClick={closeMenu}
                className={cn(
                  "flex min-h-[44px] w-full items-center justify-center rounded-btn px-4 text-sm font-semibold cursor-pointer",
                  "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900",
                  "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2",
                  "transition-colors duration-150"
                )}
              >
                {t("nav.login")}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

