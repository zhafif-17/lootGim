"use client";

import { useState } from "react";
import { Copy, Check, Eye, EyeOff } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface CodeCardProps {
  productName: string;
  variantName: string;
  code?: string;
  warrantyUntil?: string;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function DeliveredCodeCard({
  productName,
  variantName,
  code = "KODE-BELUM-TERSEDIA",
  warrantyUntil,
}: CodeCardProps) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const masked = code.replace(/./g, "•");

  return (
    <div className="rounded-card border border-surface-border bg-surface-card p-5 flex flex-col gap-3">
      <div>
        <p className="text-sm font-semibold text-text-primary">{productName}</p>
        <p className="text-xs text-text-secondary">{variantName}</p>
      </div>

      {/* Code display */}
      <div className="flex items-center justify-between gap-2 rounded-btn bg-surface-bg border border-surface-border px-4 py-3">
        <span
          className="font-mono text-base font-bold text-brand-700 tracking-wider break-all select-all"
          aria-label={`Kode produk: ${revealed ? code : "tersembunyi"}`}
        >
          {revealed ? code : masked}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? "Sembunyikan kode" : "Tampilkan kode"}
            className="p-1.5 text-text-secondary hover:text-text-primary rounded-btn transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Salin kode"
            className="flex items-center gap-1 p-1.5 text-xs text-text-secondary hover:text-brand-700 rounded-btn transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            {copied ? (
              <Check size={16} className="text-status-success" />
            ) : (
              <Copy size={16} />
            )}
          </button>
        </div>
      </div>

      {/* Warranty */}
      {warrantyUntil && (
        <p className="text-xs text-text-secondary">
          Garansi aktif sampai:{" "}
          <span className="font-medium text-text-primary">
            {formatDate(warrantyUntil)}
          </span>
        </p>
      )}
    </div>
  );
}

