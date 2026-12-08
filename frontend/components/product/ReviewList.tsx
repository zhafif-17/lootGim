import { Star } from "lucide-react";
import type { PublicReviewItem } from "@/lib/api";

interface ReviewListProps {
  reviews: PublicReviewItem[];
  ratingAvg: number;
  reviewCount: number;
}

function StarRow({ rating, max = 5 }: { rating: number; max?: number }) {
  const filled = Math.round(rating);
  return (
    <span className="flex" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          size={13}
          className={
            i < filled
              ? "fill-status-warning text-status-warning"
              : "text-surface-border fill-surface-border"
          }
        />
      ))}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ReviewList({ reviews, ratingAvg, reviewCount }: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-card border border-surface-border bg-surface-card p-6 text-center">
        <p className="text-sm text-text-secondary">Belum ada ulasan untuk produk ini.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Summary */}
      <div className="flex items-center gap-4 rounded-card border border-surface-border bg-surface-card p-4">
        <div className="flex flex-col items-center gap-1">
          <p className="text-4xl font-bold text-text-primary">{ratingAvg.toFixed(1)}</p>
          <StarRow rating={ratingAvg} />
          <p className="text-xs text-text-secondary">{reviewCount} ulasan</p>
        </div>
      </div>

      {/* Review items */}
      <ul className="flex flex-col gap-3" aria-label="Daftar ulasan">
        {reviews.map((r) => (
          <li
            key={r.id}
            className="rounded-card border border-surface-border bg-surface-card p-4"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                {/* Avatar: initials */}
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700"
                >
                  {r.buyerName.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{r.buyerName}</p>
                  <StarRow rating={r.rating} />
                </div>
              </div>
              <time
                dateTime={r.createdAt}
                className="text-xs text-text-secondary whitespace-nowrap"
              >
                {formatDate(r.createdAt)}
              </time>
            </div>
            <p className="text-sm text-text-primary leading-relaxed">{r.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
