import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Smartphone, Wifi, Zap, Gamepad2, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Top-Up & PPOB Instan | LootGim",
  description:
    "Isi pulsa, paket data, token PLN, dan top-up voucher game otomatis 24 jam dengan garansi refund jika gagal.",
};

export const TOPUP_CATEGORIES = [
  {
    slug: "pulsa",
    name: "Pulsa",
    description: "Telkomsel, XL, Indosat, Tri, Smartfren",
    icon: Smartphone,
    color: "bg-blue-50 text-blue-600",
  },
  {
    slug: "paket-data",
    name: "Paket Data",
    description: "Kuota internet harian, mingguan, dan bulanan",
    icon: Wifi,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    slug: "token-pln",
    name: "Token PLN",
    description: "Token listrik prabayar 20rb s/d 1jt",
    icon: Zap,
    color: "bg-amber-50 text-amber-600",
  },
  {
    slug: "top-up-game",
    name: "Top Up Game",
    description: "Mobile Legends, Free Fire, PUBG Mobile, Genshin",
    icon: Gamepad2,
    color: "bg-purple-50 text-purple-600",
  },
];

export default function TopupIndexPage() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">
          Top-Up & Tagihan Instan
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Transaksi diproses otomatis hitungan detik. Refund otomatis jika sistem gagal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TOPUP_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <Link
              key={cat.slug}
              href={`/topup/${cat.slug}`}
              className="group flex flex-col justify-between rounded-card border border-surface-border bg-surface-card p-6 shadow-card hover:border-brand-300 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
            >
              <div>
                <span
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-card ${cat.color} mb-4`}
                >
                  <Icon size={24} />
                </span>
                <h2 className="text-base font-bold text-text-primary group-hover:text-brand-700 transition-colors">
                  {cat.name}
                </h2>
                <p className="mt-1.5 text-xs text-text-secondary leading-relaxed">
                  {cat.description}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-1 text-xs font-semibold text-brand-700">
                Pilih Produk
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

