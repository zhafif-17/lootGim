"use client";

import { ShoppingCart } from "lucide-react";
import { useCartCount } from "@/hooks/useCart";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function CartButton({ className }: { className?: string }) {
  const count = useCartCount();

  return (
    <Link
      href="/keranjang"
      aria-label={`Keranjang${count > 0 ? `, ${count} item` : ""}`}
      className={cn(
        "relative flex h-9 w-9 items-center justify-center rounded cursor-pointer",
        "text-text-secondary hover:bg-surface-bg hover:text-text-primary",
        "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
        "transition-colors duration-150",
        className
      )}
    >
      <ShoppingCart size={20} aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center",
            "rounded-full bg-brand-700 text-[10px] font-bold text-white"
          )}
        >
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

