import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  /** Number of repeated rows — useful for list skeletons */
  rows?: number;
}

/** Single skeleton bar */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded bg-surface-border",
        // Shimmer — disabled automatically via prefers-reduced-motion in globals.css
        "animate-pulse",
        className
      )}
    />
  );
}

/** Skeleton for a product card */
export function ProductCardSkeleton() {
  return (
    <div className="rounded-card border border-surface-border bg-surface-card shadow-card p-4 flex flex-col gap-3">
      <Skeleton className="h-36 w-full rounded" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex gap-2 mt-1">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-12" />
      </div>
    </div>
  );
}

/** Skeleton for a table row */
export function TableRowSkeleton({ cols = 4 }: { cols?: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className="h-4 w-full max-w-[120px]" />
        </td>
      ))}
    </tr>
  );
}

/** Skeleton for a list of rows */
export function ListSkeleton({ rows = 5, cols = 4 }: SkeletonProps & { cols?: number }) {
  return (
    <tbody>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRowSkeleton key={i} cols={cols} />
      ))}
    </tbody>
  );
}

