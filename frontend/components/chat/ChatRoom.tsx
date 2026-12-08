"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  getBuyerChatThread,
  sendBuyerChatMessage,
  type BuyerChatThread,
} from "@/lib/api";
import { cn } from "@/lib/utils";

function formatClock(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatRoom({ token }: { token: string }) {
  const { toast } = useToast();
  const [thread, setThread] = useState<BuyerChatThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchThread = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setErrorMsg(null);
      }
      try {
        const data = await getBuyerChatThread(token);
        setThread(data);
        setErrorMsg(null);
      } catch (err: any) {
        if (!silent) {
          setErrorMsg(
            err?.body?.message ??
              "Tautan percakapan tidak valid atau sudah kedaluwarsa."
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchThread(false);
    const timer = setInterval(() => {
      fetchThread(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread?.messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    if (trimmed.length > 1000) {
      toast("Pesan maksimal 1000 karakter.", "warning");
      return;
    }

    setSending(true);
    try {
      const msg = await sendBuyerChatMessage(token, trimmed);
      setInput("");
      setThread((prev) =>
        prev
          ? {
              ...prev,
              messages: [...prev.messages, msg],
            }
          : prev
      );
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal mengirim pesan.", "error");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-screen-md px-4 py-8 sm:px-6">
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 space-y-4"
        >
          <p className="text-sm text-text-secondary">
            Memuat ruang percakapan...
          </p>
          <div className="h-64 rounded-btn bg-surface-bg animate-pulse" />
        </div>
      </div>
    );
  }

  if (errorMsg || !thread) {
    return (
      <div className="mx-auto max-w-screen-md px-4 py-10 sm:px-6">
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/70 p-6 text-center space-y-3"
        >
          <AlertCircle
            size={28}
            className="text-status-error mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">
            {errorMsg ?? "Percakapan tidak ditemukan."}
          </p>
          <div className="flex justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => fetchThread(false)}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Muat Ulang
            </Button>
            <Link
              href="/katalog"
              className="inline-flex min-h-[44px] items-center rounded-btn bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition-colors cursor-pointer"
            >
              Ke Katalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-md px-4 py-6 sm:px-6">
      <Link
        href={`/produk/${thread.productSlug}` as Parameters<typeof Link>[0]["href"]}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 mb-4 cursor-pointer"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke {thread.productName}
      </Link>

      <div className="flex flex-col h-[75vh] min-h-[500px] rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
        <header className="flex items-center justify-between gap-2 border-b border-surface-border px-4 py-3 sm:px-5 sm:py-4 bg-surface-card shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Store size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-sm! sm:text-base! font-bold text-text-primary leading-tight! flex items-center gap-1.5 truncate">
                <span>{thread.storeName}</span>
                {thread.sellerVerified && (
                  <ShieldCheck
                    size={14}
                    className="text-status-info shrink-0"
                    aria-label="Toko terverifikasi"
                  />
                )}
              </h1>
              <p className="text-xs text-text-secondary truncate mt-0.5">
                Produk: {thread.productName}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => fetchThread(true)}
            aria-label="Segarkan percakapan"
          >
            <RefreshCw size={14} aria-hidden="true" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-surface-bg/40">
          <div className="mx-auto max-w-md rounded-card border border-status-warning/40 bg-yellow-50/60 p-3 text-center">
            <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-status-warning mb-0.5">
              <ShieldAlert size={14} aria-hidden="true" />
              Pemberitahuan Sistem
            </p>
            <p className="text-xs text-text-secondary">
              Jangan membagikan kata sandi atau bertransaksi di luar platform LootGim demi perlindungan garansi.
            </p>
          </div>

          {thread.messages.length === 0 && (
            <p className="text-center text-xs text-text-secondary py-8">
              Belum ada pesan. Kirim pertanyaan Anda ke {thread.storeName} di bawah.
            </p>
          )}

          {thread.messages.map((m) => {
            const isBuyer = m.senderRole.toUpperCase() === "BUYER";

            return (
              <div
                key={m.id}
                className={cn(
                  "flex flex-col max-w-[80%] sm:max-w-[70%]",
                  isBuyer ? "ml-auto items-end" : "mr-auto items-start"
                )}
              >
                <div
                  className={cn(
                    "rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs whitespace-pre-wrap break-words",
                    isBuyer
                      ? "bg-brand-700 text-white rounded-br-xs"
                      : "bg-surface-card border border-surface-border text-text-primary rounded-bl-xs"
                  )}
                >
                  {m.body}
                </div>
                <span className="text-[10px] text-text-secondary mt-1 px-1">
                  {isBuyer ? thread.buyerName : thread.storeName} -{" "}
                  {formatClock(m.createdAt)}
                </span>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-surface-border bg-surface-card p-3 sm:p-4 shrink-0"
        >
          <input
            type="text"
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ketik pesan ke penjual (maks. 1000 karakter)..."
            aria-label="Ketik pesan"
            className="flex-1 min-w-0 min-h-[44px] rounded-input border border-surface-border bg-surface-bg px-4 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:border-brand-700 focus-visible:outline-none"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={sending}
            disabled={!input.trim() || sending}
            aria-label="Kirim pesan"
            className="shrink-0"
          >
            <Send size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Kirim</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
