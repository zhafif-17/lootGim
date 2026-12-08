"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useId,
  useEffect,
  useRef,
} from "react";
import { X, CheckCircle, AlertTriangle, XCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "warning" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant, duration?: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const variantConfig: Record<
  ToastVariant,
  { icon: React.ElementType; classes: string; label: string }
> = {
  success: {
    icon: CheckCircle,
    classes: "border-status-success/30 bg-green-50 text-status-success",
    label: "Berhasil",
  },
  warning: {
    icon: AlertTriangle,
    classes: "border-status-warning/30 bg-amber-50 text-status-warning",
    label: "Perhatian",
  },
  error: {
    icon: XCircle,
    classes: "border-status-error/30 bg-red-50 text-status-error",
    label: "Gagal",
  },
  info: {
    icon: Info,
    classes: "border-status-info/30 bg-brand-50 text-status-info",
    label: "Info",
  },
};

function ToastItem({
  item,
  onClose,
}: {
  item: ToastItem;
  onClose: (id: string) => void;
}) {
  const { icon: Icon, classes, label } = variantConfig[item.variant];
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const dur = item.duration ?? 4000;
    timerRef.current = setTimeout(() => onClose(item.id), dur);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [item.id, item.duration, onClose]);

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={cn(
        "flex items-start gap-3 rounded-card border p-3 shadow-card",
        "max-w-sm w-full",
        classes
      )}
    >
      <Icon size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-snug">{item.message}</p>
      </div>
      <button
        onClick={() => onClose(item.id)}
        aria-label={`Tutup notifikasi ${label}`}
        className="shrink-0 cursor-pointer rounded opacity-60 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-1 transition-opacity"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, variant: ToastVariant = "info", duration = 4000) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev.slice(-4), { id, message, variant, duration }]);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast region */}
      <div
        aria-label="Notifikasi"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end pointer-events-none"
      >
        {toasts.map((item) => (
          <div key={item.id} className="pointer-events-auto">
            <ToastItem item={item} onClose={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be inside ToastProvider");
  return ctx;
}

