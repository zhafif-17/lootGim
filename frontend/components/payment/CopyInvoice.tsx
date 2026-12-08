"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyInvoice({ invoice }: { invoice: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(invoice);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available (e.g. HTTP without user gesture)
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Tersalin" : `Salin nomor invoice ${invoice}`}
      className="flex shrink-0 items-center gap-1.5 rounded-btn border border-surface-border bg-surface-card px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-brand-50 hover:text-brand-700 hover:border-brand-300 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
    >
      {copied ? (
        <>
          <Check size={13} className="text-status-success" aria-hidden="true" />
          <span className="text-status-success">Tersalin</span>
        </>
      ) : (
        <>
          <Copy size={13} aria-hidden="true" />
          Salin
        </>
      )}
    </button>
  );
}

