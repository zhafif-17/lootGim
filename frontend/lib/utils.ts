import { clsx, type ClassValue } from "clsx";

/** Merge Tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Format rupiah: 85000 → "Rp 85.000" */
export function formatRupiah(amount: number): string {
  return "Rp " + amount.toLocaleString("id-ID");
}

/** Format relative date */
export function formatDate(date: Date | string, locale = "id"): string {
  return new Date(date).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Validate invoice format LG-YYMMDD-XXXXXX */
export function isValidInvoice(invoice: string): boolean {
  return /^LG-\d{6}-[A-HJ-NP-Z2-9]{6}$/.test(invoice);
}

/** Validate Indonesian phone number */
export function isValidPhone(phone: string): boolean {
  return /^(08|628)\d{8,11}$/.test(phone.replace(/\D/g, ""));
}

