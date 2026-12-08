"use client";

import { useState, useTransition, useCallback } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

export interface FilterState {
  minPrice: string;
  maxPrice: string;
  minRating: string;
  sort: string;
}

interface CatalogFilterProps {
  initialFilters: FilterState;
}

const SORT_OPTIONS = [
  { value: "terlaris", labelId: "Terlaris", labelEn: "Best Selling" },
  { value: "termurah", labelId: "Termurah", labelEn: "Cheapest" },
  { value: "terbaru", labelId: "Terbaru", labelEn: "Newest" },
];

const RATING_OPTIONS = [
  { value: "", labelId: "Semua rating", labelEn: "All ratings" },
  { value: "4", labelId: "4 ke atas", labelEn: "4 and above" },
  { value: "3", labelId: "3 ke atas", labelEn: "3 and above" },
];

export function CatalogFilter({ initialFilters }: CatalogFilterProps) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [mobileOpen, setMobileOpen] = useState(false);

  const applyFilters = useCallback(
    (next: FilterState) => {
      const params = new URLSearchParams();
      if (next.minPrice) params.set("minHarga", next.minPrice);
      if (next.maxPrice) params.set("maxHarga", next.maxPrice);
      if (next.minRating) params.set("rating", next.minRating);
      if (next.sort && next.sort !== "terlaris") params.set("urut", next.sort);

      startTransition(() => {
        router.push(
          `${pathname}${params.toString() ? "?" + params.toString() : ""}` as Parameters<typeof router.push>[0]
        );
      });
    },
    [pathname, router]
  );

  const update = (key: keyof FilterState, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    // Sort changes apply immediately; price/rating apply on button click
    if (key === "sort") applyFilters(next);
    if (key === "minRating") applyFilters(next);
  };

  const reset = () => {
    const empty: FilterState = { minPrice: "", maxPrice: "", minRating: "", sort: "terlaris" };
    setFilters(empty);
    applyFilters(empty);
  };

  const hasActive =
    filters.minPrice || filters.maxPrice || filters.minRating || filters.sort !== "terlaris";

  const filterBody = (
    <div className="flex flex-col gap-4">
      {/* Sort */}
      <Select
        label={t("catalog.filter.sort")}
        value={filters.sort}
        onChange={(e) => update("sort", e.target.value)}
        options={SORT_OPTIONS.map((o) => ({ value: o.value, label: o.labelId }))}
      />

      {/* Rating */}
      <Select
        label={t("catalog.filter.rating")}
        value={filters.minRating}
        onChange={(e) => update("minRating", e.target.value)}
        options={RATING_OPTIONS.map((o) => ({ value: o.value, label: o.labelId }))}
      />

      {/* Price */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-text-primary mb-1">
          {t("catalog.filter.price")}
        </legend>
        <Input
          type="number"
          placeholder={t("catalog.filter.minPrice")}
          value={filters.minPrice}
          onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
          min={0}
        />
        <Input
          type="number"
          placeholder={t("catalog.filter.maxPrice")}
          value={filters.maxPrice}
          onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
          min={0}
        />
        <Button
          size="sm"
          variant="secondary"
          loading={isPending}
          onClick={() => applyFilters(filters)}
          fullWidth
        >
          Terapkan harga
        </Button>
      </fieldset>

      {/* Reset */}
      {hasActive && (
        <Button
          size="sm"
          variant="ghost"
          onClick={reset}
          className="text-status-error hover:bg-red-50"
        >
          <X size={14} aria-hidden="true" />
          Hapus semua filter
        </Button>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <div className="flex w-full items-center gap-2.5 lg:hidden">
        <Button
          variant="secondary"
          size="md"
          onClick={() => setMobileOpen((o) => !o)}
          aria-expanded={mobileOpen}
          className="shrink-0"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filter
          {hasActive && (
            <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-700 text-[10px] text-white">
              !
            </span>
          )}
        </Button>

        {/* Inline sort for mobile */}
        <div className="flex-1 sm:flex-none sm:w-44">
          <Select
            value={filters.sort}
            onChange={(e) => update("sort", e.target.value)}
            options={SORT_OPTIONS.map((o) => ({ value: o.value, label: o.labelId }))}
            aria-label={t("catalog.filter.sort")}
            className="min-h-[44px]"
          />
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="w-full rounded-card border border-surface-border bg-surface-card p-4 lg:hidden">
          {filterBody}
        </div>
      )}

      {/* Desktop sidebar */}
      <aside
        aria-label="Filter katalog"
        className="hidden lg:block w-56 shrink-0"
      >
        <div className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card sticky top-20">
          <p className="text-sm font-bold text-text-primary mb-4">Filter</p>
          {filterBody}
        </div>
      </aside>
    </>
  );
}

