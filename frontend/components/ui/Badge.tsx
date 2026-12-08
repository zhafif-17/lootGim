import { cn } from "@/lib/utils";

type BadgeVariant =
  | "brand"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "neutral";

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  brand: "bg-brand-100 text-brand-700",
  success: "bg-green-100 text-status-success",
  warning: "bg-amber-100 text-status-warning",
  error: "bg-red-100 text-status-error",
  info: "bg-brand-50 text-status-info",
  neutral: "bg-surface-bg text-text-secondary border border-surface-border",
};

export function Badge({
  variant = "neutral",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

