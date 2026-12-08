"use client";

import { useState } from "react";
import { Save, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

interface CategoryCommission {
  slug: string;
  name: string;
  percent: number;
}

const INITIAL_CATEGORY_COMMISSIONS: CategoryCommission[] = [
  { slug: "ai-tools", name: "AI & Tools", percent: 5 },
  { slug: "game", name: "Game", percent: 5 },
  { slug: "software", name: "Software", percent: 5 },
  { slug: "lainnya", name: "Lainnya", percent: 5 },
];

export default function AdminKomisiPage() {
  const { toast } = useToast();
  const [globalCommission, setGlobalCommission] = useState("5");
  const [categories, setCategories] = useState<CategoryCommission[]>(INITIAL_CATEGORY_COMMISSIONS);
  const [minWithdrawal, setMinWithdrawal] = useState("50000");
  const [topupMarginRupiah, setTopupMarginRupiah] = useState("0");
  const [loading, setLoading] = useState(false);

  const handleCategoryChange = (slug: string, val: string) => {
    const num = Number(val);
    setCategories((prev) =>
      prev.map((c) => (c.slug === slug ? { ...c, percent: isNaN(num) ? 0 : num } : c))
    );
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    setLoading(false);
    toast("Pengaturan komisi dan skema biaya berhasil diperbarui!", "success");
  };

  return (
    <div className="max-w-screen-md mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          Pengaturan Komisi & Skema Biaya
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Atur persentase bagi hasil platform marketplace, margin produk top-up PPOB, dan batas penarikan.
        </p>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Global settings */}
        <section
          aria-labelledby="global-fee-heading"
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <h2 id="global-fee-heading" className="text-base font-bold text-text-primary">
            Ketentuan Biaya Global Platform
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Komisi Default Penjualan Marketplace (%)"
              type="number"
              value={globalCommission}
              onChange={(e) => setGlobalCommission(e.target.value)}
              hint="Persentase yang dipotong dari tiap transaksi sukses"
              required
            />

            <Input
              label="Batas Minimum Penarikan Saldo (Rp)"
              type="number"
              value={minWithdrawal}
              onChange={(e) => setMinWithdrawal(e.target.value)}
              hint="Berlaku untuk akun Penjual & Affiliate"
              required
            />
          </div>

          <div className="pt-2">
            <Input
              label="Margin Tambahan Top-Up Digiflazz (Rp)"
              type="number"
              value={topupMarginRupiah}
              onChange={(e) => setTopupMarginRupiah(e.target.value)}
              hint="Biaya markup margin per transaksi PPOB (default PRD: Rp 0)"
              required
            />
          </div>
        </section>

        {/* Per-Category Commission Overrides */}
        <section
          aria-labelledby="category-fee-heading"
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <div>
              <h2 id="category-fee-heading" className="text-base font-bold text-text-primary">
                Komisi Khusus Per Kategori Produk
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Bisa dikustomisasi jika ingin menetapkan tarif berbeda untuk kategori tertentu.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {categories.map((cat) => (
              <div
                key={cat.slug}
                className="flex items-center justify-between p-3.5 rounded-btn border border-surface-border bg-surface-bg/40"
              >
                <div>
                  <span className="font-semibold text-sm text-text-primary block">
                    {cat.name}
                  </span>
                  <span className="font-mono text-xs text-text-secondary">
                    slug: {cat.slug}
                  </span>
                </div>
                <div className="flex items-center gap-2 w-32">
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={cat.percent}
                    onChange={(e) => handleCategoryChange(cat.slug, e.target.value)}
                    className="w-full text-right font-mono font-bold text-sm rounded-btn border border-surface-border bg-surface-card px-3 py-1.5 text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700"
                  />
                  <span className="text-sm font-bold text-text-primary">%</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
          >
            <Save size={16} />
            Simpan Semua Pengaturan
          </Button>
        </div>
      </form>
    </div>
  );
}

