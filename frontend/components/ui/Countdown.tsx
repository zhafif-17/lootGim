"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface CountdownProps {
  /** Target date/time (server-authoritative) */
  endsAt: Date | string;
  /** Optional server reference timestamp to avoid device clock skew */
  serverTime?: Date | string | null;
  onExpire?: () => void;
  className?: string;
  /** Label prefix, e.g. "Berakhir dalam" */
  label?: string;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function getRemainingSeconds(targetMs: number, clockOffsetMs: number): number {
  if (Number.isNaN(targetMs)) return 0;
  return Math.max(0, Math.floor((targetMs - (Date.now() + clockOffsetMs)) / 1000));
}

export function Countdown({
  endsAt,
  serverTime,
  onExpire,
  className,
  label,
}: CountdownProps) {
  const targetMs =
    endsAt instanceof Date ? endsAt.getTime() : new Date(endsAt).getTime();
  const serverMs = serverTime
    ? serverTime instanceof Date
      ? serverTime.getTime()
      : new Date(serverTime).getTime()
    : Number.NaN;

  // Initialize as null so SSR and initial client hydration produce identical markup.
  const [seconds, setSeconds] = useState<number | null>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);

  const onExpireRef = useRef(onExpire);
  const expiredFiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expiredFiredRef.current = false;
    const clockOffsetMs = Number.isNaN(serverMs) ? 0 : serverMs - Date.now();

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncReduced = () => setPrefersReduced(media.matches);
    syncReduced();
    media.addEventListener("change", syncReduced);

    const updateRemaining = () => {
      const remaining = getRemainingSeconds(targetMs, clockOffsetMs);
      setSeconds(remaining);
      if (remaining <= 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onExpireRef.current?.();
      }
      return remaining;
    };

    const initialRemaining = updateRemaining();
    let interval: ReturnType<typeof setInterval> | null = null;

    if (!media.matches && initialRemaining > 0) {
      interval = setInterval(() => {
        const remaining = updateRemaining();
        if (remaining <= 0 && interval) {
          clearInterval(interval);
          interval = null;
        }
      }, 1000);
    }

    return () => {
      media.removeEventListener("change", syncReduced);
      if (interval) clearInterval(interval);
    };
  }, [targetMs, serverMs]);

  if (seconds === null) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 font-mono text-sm font-medium tabular-nums text-text-primary",
          className
        )}
        aria-live="off"
      >
        {label && (
          <span className="font-sans font-normal text-text-secondary">{label}</span>
        )}
        <span aria-hidden="true">--:--</span>
      </span>
    );
  }

  if (seconds <= 0 && !prefersReduced) {
    return (
      <span className={cn("text-status-error text-sm font-medium", className)}>
        Berakhir
      </span>
    );
  }

  if (prefersReduced) {
    const target = new Date(targetMs);
    return (
      <span className={cn("text-sm text-text-secondary", className)}>
        {label && <span className="mr-1">{label}</span>}
        <time dateTime={target.toISOString()}>
          {target.toLocaleString("id-ID", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </time>
      </span>
    );
  }

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono text-sm font-medium tabular-nums",
        seconds < 300 ? "text-status-error" : "text-text-primary",
        className
      )}
      aria-live="off"
      aria-label={`${label ?? ""} ${h} jam ${m} menit ${s} detik`}
    >
      {label && (
        <span className="font-sans font-normal text-text-secondary">{label}</span>
      )}
      <span aria-hidden="true">
        {h > 0 && <>{pad(h)}:</>}
        {pad(m)}:{pad(s)}
      </span>
    </span>
  );
}
