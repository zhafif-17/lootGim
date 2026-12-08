"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export interface HomeBannerSlide {
  id: number;
  title: string;
  subtitle?: string;
  bgClass?: string;
  cta?: {
    label: string;
    href: string;
  };
  linkUrl?: string | null;
}

interface BannerCarouselProps {
  banners: HomeBannerSlide[];
}

export function BannerCarousel({ banners }: BannerCarouselProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReduced =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const prev = useCallback(
    () => setActive((i) => (i - 1 + banners.length) % banners.length),
    [banners.length]
  );
  const next = useCallback(
    () => setActive((i) => (i + 1) % banners.length),
    [banners.length]
  );

  // Auto-rotate every 5s (skip if reduced-motion or paused)
  useEffect(() => {
    if (prefersReduced || paused || banners.length <= 1) return;
    const id = setInterval(next, 5000);
    return () => clearInterval(id);
  }, [next, paused, prefersReduced, banners.length]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [prev, next]);

  if (banners.length === 0) return null;

  return (
    <section
      aria-label="Banner promosi"
      aria-roledescription="carousel"
      className="relative overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Slides */}
      <div
        className="flex"
        style={{
          transform: `translateX(-${active * 100}%)`,
          transition: prefersReduced ? "none" : "transform 400ms ease-in-out",
        }}
        aria-live="polite"
      >
        {banners.map((banner, i) => {
          const ctaHref = banner.cta?.href ?? banner.linkUrl ?? "/katalog";
          const ctaLabel = banner.cta?.label ?? "Lihat Katalog Produk";

          return (
            <div
              key={banner.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`Banner ${i + 1} dari ${banners.length}: ${banner.title}`}
              aria-hidden={i !== active}
              className={cn(
                "min-w-full px-4 py-14 md:py-20",
                banner.bgClass ?? "bg-brand-800"
              )}
            >
              <div className="mx-auto max-w-3xl text-center text-white">
                <h1 className="text-3xl font-bold leading-tight md:text-4xl lg:text-5xl">
                  {banner.title}
                </h1>
                {banner.subtitle && (
                  <p className="mx-auto mt-4 max-w-xl text-base text-white/85 md:text-lg">
                    {banner.subtitle}
                  </p>
                )}
                <div className="mt-8">
                  <Link
                    href={ctaHref as Parameters<typeof Link>[0]["href"]}
                    tabIndex={i !== active ? -1 : 0}
                    className={cn(
                      "inline-flex h-11 items-center rounded-btn px-6 font-medium",
                      "bg-white text-brand-800 hover:bg-brand-50",
                      "focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2",
                      "transition-colors duration-150 cursor-pointer"
                    )}
                  >
                    {ctaLabel}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Prev / Next */}
      {banners.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Banner sebelumnya"
            className={cn(
              "absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer",
              "flex h-9 w-9 items-center justify-center rounded-full",
              "bg-black/20 text-white hover:bg-black/40",
              "focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1",
              "transition-colors duration-150"
            )}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Banner berikutnya"
            className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer",
              "flex h-9 w-9 items-center justify-center rounded-full",
              "bg-black/20 text-white hover:bg-black/40",
              "focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1",
              "transition-colors duration-150"
            )}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </>
      )}

      {/* Dots */}
      {banners.length > 1 && (
        <div
          role="tablist"
          aria-label="Pilih banner"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2"
        >
          {banners.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Banner ${i + 1}`}
              onClick={() => setActive(i)}
              className={cn(
                "h-2 cursor-pointer rounded-full transition-all duration-200",
                i === active ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/70",
                "focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1"
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
