"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900 disabled:bg-brand-200 disabled:text-brand-400",
  secondary:
    "bg-transparent text-brand-700 border border-brand-700 hover:bg-brand-50 active:bg-brand-100 disabled:border-brand-200 disabled:text-brand-300",
  ghost:
    "bg-transparent text-text-secondary hover:bg-surface-bg hover:text-text-primary active:bg-surface-border disabled:text-brand-200",
  danger:
    "bg-status-error text-white hover:opacity-90 active:opacity-80 disabled:opacity-40",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm gap-1.5 min-h-[36px]",
  md: "px-4 py-2 text-sm gap-2 min-h-[44px]",
  lg: "px-6 py-2.5 text-base gap-2 min-h-[52px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      disabled,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        aria-busy={loading}
        className={cn(
          // Base
          "inline-flex items-center justify-center font-medium rounded-btn transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2",
          // Cursor
          isDisabled ? "cursor-not-allowed" : "cursor-pointer",
          // Width
          fullWidth && "w-full",
          // Variant + Size
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin shrink-0"
            style={{ width: 16, height: 16 }}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

