import { cn } from "@/lib/utils";

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  /** Adds a hover state — only use when the card is clickable */
  hoverable?: boolean;
  as?: React.ElementType;
  [key: string]: unknown;
}

export function Card({
  children,
  className,
  hoverable = false,
  as: Tag = "div",
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn(
        "rounded-card bg-surface-card border border-surface-border shadow-card",
        hoverable &&
          "cursor-pointer transition-colors duration-150 hover:border-brand-300 hover:shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("p-4", className)}>{children}</div>;
}

