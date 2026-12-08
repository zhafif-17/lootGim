import { PackageSearch, ShoppingCart, FileSearch, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

type EmptyVariant = "default" | "cart" | "orders" | "search" | "users";

interface EmptyStateProps {
  variant?: EmptyVariant;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

const iconMap: Record<EmptyVariant, React.ElementType> = {
  default: PackageSearch,
  cart: ShoppingCart,
  orders: FileSearch,
  search: FileSearch,
  users: Users,
};

export function EmptyState({
  variant = "default",
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const Icon = iconMap[variant];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-16 px-4 text-center",
        className
      )}
    >
      <div className="rounded-full bg-surface-bg p-4">
        <Icon
          size={32}
          className="text-brand-400"
          aria-hidden="true"
          strokeWidth={1.5}
        />
      </div>

      <div className="max-w-xs">
        <p className="font-medium text-text-primary">{title}</p>
        {description && (
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
        )}
      </div>

      {action && (
        <Button variant="secondary" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

