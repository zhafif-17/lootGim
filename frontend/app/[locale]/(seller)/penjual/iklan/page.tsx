"use client";

import { useState } from "react";
import { Plus, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";

interface SponsorBooking {
  id: number;
  slotName: string;
  startDate: string;
  endDate: string;
  cost: number;
  status: "ACTIVE" | "EXPIRED" | "QUEUED";
}

const DUMMY_BOOKINGS: SponsorBooking[] = [
  {
    id: 1,
    slotName: "Slot Toko Unggulan Beranda #1",
    startDate: "2026-11-20",
    endDate: "2026-11-27",
    cost: 150000,
    status: "ACTIVE",
  },
];

export default function IklanPenjualPage() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Pemesanan slot sponsor berhasil! Menunggu moderasi banner.", "success");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Iklan & Slot Sponsor Toko
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Promosikan toko Anda di bagian "Toko Pilihan" pada halaman beranda utama.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setShowForm((v) => !v)}
          className="w-fit"
        >
          <Plus size={16} />
          Sewa Slot Sponsor
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleBooking}
          className="rounded-card border border-surface-border bg-surface-card p-6 shadow-card space-y-4"
        >
          <h2 className="text-sm font-bold text-text-primary">
            Sewa Slot Iklan Toko Pilihan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-text-primary mb-1 block">
                Pilih Durasi
              </label>
              <select className="w-full rounded-input border border-surface-border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-brand-700">
                <option value="7">7 Hari - Rp 150.000</option>
                <option value="14">14 Hari - Rp 275.000</option>
                <option value="30">30 Hari - Rp 500.000</option>
              </select>
            </div>

            <Input
              label="Tanggal Mulai Tayang"
              type="date"
              defaultValue="2026-11-28"
              required
            />
          </div>

          <div className="p-3.5 rounded-btn bg-surface-bg border border-surface-border text-xs text-text-secondary space-y-1">
            <span className="font-semibold text-text-primary block">Ketentuan Slot:</span>
            <p>1. Toko harus memiliki status Terverifikasi.</p>
            <p>2. Minimal rating toko 4.5 dan memiliki minimal 3 produk aktif.</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowForm(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Bayar & Pasang Iklan
            </Button>
          </div>
        </form>
      )}

      {/* Mobile card list (< md) */}
      <ul className="space-y-3 md:hidden" role="list" aria-label="Daftar slot iklan sponsor">
        {DUMMY_BOOKINGS.map((b) => (
          <li
            key={b.id}
            className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
          >
            <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3">
              <p className="text-sm font-semibold text-text-primary leading-snug">
                {b.slotName}
              </p>
              <Badge variant={b.status === "ACTIVE" ? "success" : "neutral"} className="shrink-0">
                {b.status}
              </Badge>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="block text-[11px] text-text-secondary">Periode Tayang</span>
                <span className="font-medium text-text-primary">
                  {b.startDate} s.d. {b.endDate}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[11px] text-text-secondary">Biaya Sewa</span>
                <span className="text-sm font-bold text-brand-700 tabular-nums">
                  {formatRupiah(b.cost)}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Desktop table (>= md) */}
      <div className="hidden md:block rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" role="table">
            <thead>
              <tr className="border-b border-surface-border bg-surface-bg/50 text-xs text-text-secondary">
                <th className="py-3 px-4">Nama Penempatan</th>
                <th className="py-3 px-4 whitespace-nowrap">Tanggal Mulai</th>
                <th className="py-3 px-4 whitespace-nowrap">Tanggal Berakhir</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Biaya Sewa</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {DUMMY_BOOKINGS.map((b) => (
                <tr key={b.id} className="hover:bg-surface-bg/40">
                  <td className="py-3.5 px-4 font-semibold text-text-primary text-xs">
                    {b.slotName}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-text-secondary whitespace-nowrap">
                    {b.startDate}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-text-secondary whitespace-nowrap">
                    {b.endDate}
                  </td>
                  <td className="py-3.5 px-4 text-right text-xs font-bold text-brand-700 tabular-nums whitespace-nowrap">
                    {formatRupiah(b.cost)}
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <Badge variant={b.status === "ACTIVE" ? "success" : "neutral"}>
                      {b.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

