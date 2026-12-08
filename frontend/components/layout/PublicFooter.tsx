import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const FOOTER_LINKS = [
  { href: "/cek-invoice", key: "footer.checkInvoice" },
  { href: "/blog", key: "footer.blog" },
  { href: "/masuk", key: "footer.login" },
] as const;

export function PublicFooter() {
  const t = useTranslations();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-surface-border bg-surface-card">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 py-6 sm:flex-row sm:justify-between sm:px-6">
        {/* Brand */}
        <span className="text-sm font-bold text-brand-700">LootGim</span>

        {/* Links */}
        <nav aria-label="Navigasi footer" className="flex items-center gap-4">
          {FOOTER_LINKS.map(({ href, key }) => (
            <Link
              key={href}
              href={href}
              className={[
                "text-sm text-text-secondary hover:text-text-primary",
                "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1 rounded",
                "transition-colors duration-150",
              ].join(" ")}
            >
              {t(key)}
            </Link>
          ))}
        </nav>

        {/* Copyright */}
        <p className="text-xs text-text-secondary text-center sm:text-right">
          &copy; {year} {t("footer.copyright")}
        </p>
      </div>
    </footer>
  );
}

