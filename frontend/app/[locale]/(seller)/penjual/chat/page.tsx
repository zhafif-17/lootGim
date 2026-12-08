"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  MessageSquare,
  RefreshCw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  getSellerChatThreads,
  sendSellerChatMessage,
  type SellerChatThread,
} from "@/lib/api";

function formatTimeShort(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatPenjualPage() {
  const { toast } = useToast();
  const [threads, setThreads] = useState<SellerChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setErrorMsg(null);
    }
    try {
      const data = await getSellerChatThreads();
      setThreads(data);
      setErrorMsg(null);
      setActiveThreadId((prev) => {
        if (prev && data.some((t) => t.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch (err: any) {
      if (!silent) {
        setErrorMsg(err?.body?.message ?? "Gagal memuat daftar percakapan.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadThreads(false);
    const timer = setInterval(() => {
      loadThreads(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [loadThreads]);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.id, activeThread?.messages.length]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    const trimmed = replyText.trim();
    if (!trimmed) return;
    if (trimmed.length > 1000) {
      toast("Pesan maksimal 1000 karakter.", "warning");
      return;
    }

    setSending(true);
    try {
      const msg = await sendSellerChatMessage(activeThread.id, trimmed);
      setReplyText("");
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                lastMessage: msg.body,
                lastMessageAt: msg.createdAt,
                messages: [...t.messages, msg],
              }
            : t
        )
      );
    } catch (err: any) {
      toast(err?.body?.message ?? "Gagal mengirim balasan.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Pesan Masuk Pembeli
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Jawab pertanyaan pembeli sebelum membeli atau seputar penggunaan produk digital.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => loadThreads(false)}
        >
          <RefreshCw size={14} aria-hidden="true" />
          Muat Ulang
        </Button>
      </div>

      {loading && (
        <div
          aria-busy="true"
          className="rounded-card border border-surface-border bg-surface-card p-6 h-[420px] flex items-center justify-center text-sm text-text-secondary"
        >
          Memuat percakapan pembeli...
        </div>
      )}

      {!loading && errorMsg && (
        <div
          role="alert"
          className="rounded-card border border-status-error/30 bg-red-50/70 p-6 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm text-status-error">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => loadThreads(false)}
          >
            Coba Lagi
          </Button>
        </div>
      )}

      {!loading && !errorMsg && threads.length === 0 && (
        <div className="rounded-card border border-surface-border bg-surface-card p-10 text-center space-y-2">
          <MessageSquare
            size={28}
            className="mx-auto text-text-secondary"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-text-primary">
            Belum ada percakapan masuk
          </p>
          <p className="text-xs text-text-secondary">
            Pesan dari calon pembeli yang mengklik Chat penjual pada halaman produk akan muncul di sini.
          </p>
        </div>
      )}

      {!loading && !errorMsg && threads.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 rounded-card border border-surface-border bg-surface-card shadow-card min-h-[540px] md:h-[600px] overflow-hidden">
          <div className="border-b md:border-b-0 md:border-r border-surface-border overflow-y-auto divide-y divide-surface-border max-h-60 md:max-h-full">
            {threads.map((thread) => {
              const isSelected = thread.id === activeThread?.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setActiveThreadId(thread.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer flex flex-col gap-1 focus-visible:outline-2 focus-visible:outline-brand-700 ${
                    isSelected ? "bg-brand-50/60" : "hover:bg-surface-bg/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-text-primary truncate">
                      {thread.buyerName}
                    </span>
                    <span className="text-[10px] text-text-secondary shrink-0">
                      {formatTimeShort(thread.lastMessageAt)}
                    </span>
                  </div>
                  <span className="text-[11px] text-brand-700 line-clamp-1 font-medium">
                    {thread.productName}
                  </span>
                  <p className="text-xs text-text-secondary line-clamp-1">
                    {thread.lastMessage || "Belum ada pesan"}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-2 flex flex-col h-[420px] md:h-full bg-surface-bg/30">
            {activeThread && (
              <>
                <header className="p-4 border-b border-surface-border bg-surface-card flex items-center justify-between">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-text-primary truncate">
                      {activeThread.buyerName}
                    </h2>
                    <span className="text-xs text-text-secondary block truncate">
                      Produk: {activeThread.productName}
                    </span>
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {activeThread.messages.length === 0 && (
                    <p className="text-center text-xs text-text-secondary py-6">
                      Percakapan baru dibuka oleh pembeli.
                    </p>
                  )}
                  {activeThread.messages.map((m) => {
                    const isSeller = m.senderRole.toUpperCase() === "SELLER";
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col max-w-[75%] ${
                          isSeller ? "ml-auto items-end" : "mr-auto items-start"
                        }`}
                      >
                        <div
                          className={`rounded-2xl px-4 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                            isSeller
                              ? "bg-brand-700 text-white rounded-br-xs"
                              : "bg-surface-card border border-surface-border text-text-primary rounded-bl-xs"
                          }`}
                        >
                          {m.body}
                        </div>
                        <span className="text-[10px] text-text-secondary mt-0.5 px-1">
                          {formatTimeShort(m.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={handleSendReply}
                  className="p-3 border-t border-surface-border bg-surface-card flex gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    maxLength={1000}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Tulis balasan untuk pembeli (maks. 1000 karakter)..."
                    aria-label="Balas pesan pembeli"
                    className="flex-1 min-h-[44px] rounded-btn border border-surface-border bg-surface-bg px-3.5 py-2 text-xs text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={sending}
                    disabled={!replyText.trim() || sending}
                    aria-label="Kirim balasan"
                  >
                    <Send size={14} aria-hidden="true" />
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
