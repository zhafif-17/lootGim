"use client";

import { useEffect, useRef, useCallback } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  /** Prevent closing on overlay click */
  persistent?: boolean;
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  persistent = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstFocusRef = useRef<HTMLButtonElement>(null);

  // Open / close the native dialog element
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      dialog.showModal();
      firstFocusRef.current?.focus();
    } else {
      dialog.close();
    }
  }, [open]);

  // Escape key — handled natively by <dialog>, but we wire onClose
  const handleCancel = useCallback(
    (e: React.SyntheticEvent) => {
      e.preventDefault();
      if (!persistent) onClose();
    },
    [onClose, persistent]
  );

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (persistent) return;
      // Click outside the dialog content (on the backdrop)
      const rect = dialogRef.current?.getBoundingClientRect();
      if (!rect) return;
      const { clientX, clientY } = e;
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        onClose();
      }
    },
    [onClose, persistent]
  );

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="modal-title"
      aria-describedby={description ? "modal-desc" : undefined}
      className={cn(
        "m-auto rounded-card border border-surface-border bg-surface-card shadow-lg",
        "backdrop:bg-black/50 backdrop:backdrop-blur-sm",
        "w-full",
        sizeClasses[size],
        // Reset default dialog styles
        "open:flex open:flex-col p-0"
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-surface-border p-4">
        <div>
          <h2
            id="modal-title"
            className="text-base font-700 text-text-primary"
          >
            {title}
          </h2>
          {description && (
            <p id="modal-desc" className="mt-0.5 text-sm text-text-secondary">
              {description}
            </p>
          )}
        </div>
        <button
          ref={firstFocusRef}
          onClick={onClose}
          aria-label="Tutup dialog"
          className={cn(
            "shrink-0 rounded p-1 text-text-secondary",
            "hover:bg-surface-bg hover:text-text-primary",
            "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
            "cursor-pointer transition-colors duration-150"
          )}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      {children && (
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      )}

      {/* Footer */}
      {footer && (
        <div className="flex items-center justify-end gap-2 border-t border-surface-border p-4">
          {footer}
        </div>
      )}
    </dialog>
  );
}

