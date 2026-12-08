"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { Plus, X, Trash2 } from "lucide-react";

// ─── Dummy data ───────────────────────────────────────────────────────────────

interface AdminBanner {
  id: number;
  slot: string;
  title: string;
  linkUrl: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
  sponsor: string | null; // null = platform sendiri
}

const INITIAL_BANNERS: AdminBanner[] = [
  {
    id: 1,
    slot: "hero-1",
    title: "Ramadan Sale: Diskon s.d. 60%",
    linkUrl: "/katalog?promo=ramadan",
    startsAt: "2026-02-28",
    endsAt: "2026-03-29",
    active: true,
    sponsor: null,
  },
  {
    id: 2,
    slot: "hero-2",
    title: "Mobile Legends Diamond Murah",
    linkUrl: "/topup/mobile-legends",
    startsAt: "2026-03-01",
    endsAt: "2026-04-01",
    active: true,
    sponsor: "Toko GamingKing",
  },
  {
    id: 3,
    slot: "sidebar-1",
    title: "Voucher Netflix 30 Hari",
    linkUrl: "/produk/voucher-netflix-30hari",
    startsAt: "2026-03-10",
    endsAt: "2026-03-24",
    active: false,
    sponsor: "Toko DigitalStore",
  },
  {
    id: 4,
    slot: "flash-sale-slot",
    title: "Flash Sale Jumat: Steam Wallet",
    linkUrl: "/katalog?flash=1",
    startsAt: "2026-03-21",
    endsAt: "2026-03-21",
    active: true,
    sponsor: null,
  },
];

const SLOT_OPTIONS = [
  "hero-1",
  "hero-2",
  "hero-3",
  "sidebar-1",
  "sidebar-2",
  "flash-sale-slot",
  "popup-promo",
];

// ─── Zod schema ───────────────────────────────────────────────────────────────

const bannerSchema = z
  .object({
    slot: z.string().min(1, "Pilih slot"),
    title: z.string().trim().min(3, "Judul minimal 3 karakter"),
    linkUrl: z.string().trim().min(1, "Link URL wajib diisi"),
    startsAt: z.string().min(1, "Tanggal mulai wajib diisi"),
    endsAt: z.string().min(1, "Tanggal selesai wajib diisi"),
    sponsor: z.string().optional(),
  })
  .refine((v) => v.endsAt >= v.startsAt, {
    message: "Tanggal selesai harus setelah tanggal mulai",
    path: ["endsAt"],
  });

type BannerForm = z.infer<typeof bannerSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const slotLabel: Record<string, string> = {
  "hero-1": "Hero 1 (atas)",
  "hero-2": "Hero 2",
  "hero-3": "Hero 3",
  "sidebar-1": "Sidebar 1",
  "sidebar-2": "Sidebar 2",
  "flash-sale-slot": "Flash Sale",
  "popup-promo": "Pop-up Promo",
};

function fmt(d: string) {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminPromosiPage() {
  const { toast } = useToast();
  const [banners, setBanners] = useState<AdminBanner[]>(INITIAL_BANNERS);
  const [showForm, setShowForm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<AdminBanner | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BannerForm>({ resolver: zodResolver(bannerSchema) });

  function toggleActive(id: number) {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, active: !b.active } : b))
    );
    toast("Status banner diperbarui.", "success");
  }

  function deleteBanner(id: number) {
    setBanners((prev) => prev.filter((b) => b.id !== id));
    setConfirmDelete(null);
    toast("Banner dihapus.", "info");
  }

  function onSubmit(data: BannerForm) {
    const newBanner: AdminBanner = {
      id: Date.now(),
      slot: data.slot,
      title: data.title,
      linkUrl: data.linkUrl,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      active: true,
      sponsor: data.sponsor?.trim() || null,
    };
    setBanners((prev) => [newBanner, ...prev]);
    reset();
    setShowForm(false);
    toast("Banner baru ditambahkan.", "success");
  }

  const activeCount = banners.filter((b) => b.active).length;
  const usedSlots = [...new Set(banners.map((b) => b.slot))].length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Manajemen Banner &amp; Promosi
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Kelola banner beranda, slot flash sale, dan iklan sponsor.
          </p>
        </div>

        <Button
          type="button"
          variant={showForm ? "secondary" : "primary"}
          size="md"
          onClick={() => setShowForm((v) => !v)}
          className="w-fit shrink-0"
        >
          {showForm ? (
            <>
              <X size={16} aria-hidden="true" />
              Batal
            </>
          ) : (
            <>
              <Plus size={16} aria-hidden="true" />
              Tambah Banner
            </>
          )}
        </Button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total banner", value: banners.length },
          { label: "Sedang aktif", value: activeCount },
          { label: "Slot terpakai", value: `${usedSlots} / ${SLOT_OPTIONS.length}` },
          {
            label: "Sponsor",
            value: banners.filter((b) => b.sponsor).length,
          },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card"
          >
            <p className="text-xs text-text-secondary">{s.label}</p>
            <p className="text-2xl font-bold text-text-primary mt-1 tabular-nums">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Form tambah banner */}
      {showForm && (
        <div className="bg-surface-card rounded-card shadow-card p-5 border border-surface-border">
          <h2 className="text-base font-bold text-text-primary mb-4">
            Tambah Banner Baru
          </h2>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid sm:grid-cols-2 gap-4"
            noValidate
          >
            {/* Slot */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="slot"
                className="text-sm font-medium text-text-primary"
              >
                Slot tampilan
              </label>
              <select
                id="slot"
                {...register("slot")}
                className="border border-surface-border rounded-input px-3 py-2 text-sm bg-surface-card text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 cursor-pointer"
              >
                <option value="">-- Pilih slot --</option>
                {SLOT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {slotLabel[s] ?? s}
                  </option>
                ))}
              </select>
              {errors.slot && (
                <p className="text-xs text-status-error">{errors.slot.message}</p>
              )}
            </div>

            {/* Title */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="title"
                className="text-sm font-medium text-text-primary"
              >
                Judul banner
              </label>
              <input
                id="title"
                type="text"
                {...register("title")}
                placeholder="Contoh: Flash Sale Akhir Pekan"
                className="border border-surface-border rounded-input px-3 py-2 text-sm bg-surface-card text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              />
              {errors.title && (
                <p className="text-xs text-status-error">
                  {errors.title.message}
                </p>
              )}
            </div>

            {/* Link URL */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="linkUrl"
                className="text-sm font-medium text-text-primary"
              >
                Link URL (tujuan klik)
              </label>
              <input
                id="linkUrl"
                type="text"
                {...register("linkUrl")}
                placeholder="Contoh: /katalog?promo=sale"
                className="border border-surface-border rounded-input px-3 py-2 text-sm bg-surface-card text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              />
              {errors.linkUrl && (
                <p className="text-xs text-status-error">
                  {errors.linkUrl.message}
                </p>
              )}
            </div>

            {/* Sponsor */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="sponsor"
                className="text-sm font-medium text-text-primary"
              >
                Nama sponsor (opsional)
              </label>
              <input
                id="sponsor"
                type="text"
                {...register("sponsor")}
                placeholder="Kosongkan jika banner platform"
                className="border border-surface-border rounded-input px-3 py-2 text-sm bg-surface-card text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              />
            </div>

            {/* Tanggal mulai */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="startsAt"
                className="text-sm font-medium text-text-primary"
              >
                Tanggal mulai
              </label>
              <input
                id="startsAt"
                type="date"
                {...register("startsAt")}
                className="border border-surface-border rounded-input px-3 py-2 text-sm bg-surface-card text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 cursor-pointer"
              />
              {errors.startsAt && (
                <p className="text-xs text-status-error">
                  {errors.startsAt.message}
                </p>
              )}
            </div>

            {/* Tanggal selesai */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="endsAt"
                className="text-sm font-medium text-text-primary"
              >
                Tanggal selesai
              </label>
              <input
                id="endsAt"
                type="date"
                {...register("endsAt")}
                className="border border-surface-border rounded-input px-3 py-2 text-sm bg-surface-card text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 cursor-pointer"
              />
              {errors.endsAt && (
                <p className="text-xs text-status-error">
                  {errors.endsAt.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  reset();
                  setShowForm(false);
                }}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" size="md">
                Simpan Banner
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Banner List */}
      {banners.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card p-12 text-center text-sm text-text-secondary shadow-card">
          Belum ada banner. Tambahkan banner pertama.
        </div>
      ) : (
        <>
          {/* Mobile card list (< md) */}
          <ul className="space-y-3 md:hidden" role="list" aria-label="Daftar banner promosi">
            {banners.map((b) => (
              <li
                key={b.id}
                className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
              >
                <div className="flex items-center justify-between gap-2 border-b border-surface-border pb-2.5">
                  <Badge variant="brand">
                    {slotLabel[b.slot] ?? b.slot}
                  </Badge>
                  <Badge variant={b.active ? "success" : "neutral"}>
                    {b.active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-semibold text-text-primary leading-snug">
                    {b.title}
                  </p>
                  <p className="font-mono text-xs text-text-secondary truncate">
                    {b.linkUrl}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-text-secondary">
                  <div>
                    <span className="block text-[11px]">Sponsor</span>
                    <span className="font-medium text-text-primary">
                      {b.sponsor ?? <span className="italic text-text-secondary">Platform</span>}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px]">Periode</span>
                    <span className="font-medium text-text-primary">
                      {fmt(b.startsAt)} s.d. {fmt(b.endsAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-surface-border pt-3">
                  <Button
                    type="button"
                    variant={b.active ? "secondary" : "primary"}
                    size="md"
                    onClick={() => toggleActive(b.id)}
                    aria-label={b.active ? `Nonaktifkan ${b.title}` : `Aktifkan ${b.title}`}
                  >
                    {b.active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={() => setConfirmDelete(b)}
                    className="text-status-error hover:bg-red-50"
                    aria-label={`Hapus ${b.title}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Hapus
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop table (>= md) */}
          <div className="hidden md:block rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-bg/60 border-b border-surface-border">
                  <tr>
                    {["Slot", "Judul", "Link", "Sponsor", "Periode", "Status", "Aksi"].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left text-xs font-semibold text-text-secondary whitespace-nowrap"
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {banners.map((b) => (
                    <tr key={b.id} className="hover:bg-surface-bg/40 transition-colors">
                      {/* Slot */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="brand">
                          {slotLabel[b.slot] ?? b.slot}
                        </Badge>
                      </td>

                      {/* Judul */}
                      <td className="px-4 py-3 font-medium text-text-primary max-w-[180px] truncate">
                        {b.title}
                      </td>

                      {/* Link */}
                      <td className="px-4 py-3 font-mono text-text-secondary text-xs max-w-[160px] truncate">
                        {b.linkUrl}
                      </td>

                      {/* Sponsor */}
                      <td className="px-4 py-3 text-text-secondary whitespace-nowrap">
                        {b.sponsor ?? (
                          <span className="text-text-secondary/80 italic">Platform</span>
                        )}
                      </td>

                      {/* Periode */}
                      <td className="px-4 py-3 whitespace-nowrap text-text-secondary text-xs">
                        {fmt(b.startsAt)} s.d. {fmt(b.endsAt)}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={b.active ? "success" : "neutral"}>
                          {b.active ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </td>

                      {/* Aksi */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant={b.active ? "secondary" : "primary"}
                            size="sm"
                            onClick={() => toggleActive(b.id)}
                            aria-label={
                              b.active
                                ? `Nonaktifkan ${b.title}`
                                : `Aktifkan ${b.title}`
                            }
                          >
                            {b.active ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDelete(b)}
                            className="text-status-error hover:bg-red-50"
                            aria-label={`Hapus ${b.title}`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Confirm delete modal */}
      {confirmDelete && (
        <Modal
          open={!!confirmDelete}
          onClose={() => setConfirmDelete(null)}
          title="Hapus banner?"
          size="sm"
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setConfirmDelete(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                onClick={() => deleteBanner(confirmDelete.id)}
              >
                Ya, Hapus
              </Button>
            </>
          }
        >
          <p className="text-sm text-text-secondary leading-relaxed">
            Banner <strong className="text-text-primary">{confirmDelete.title}</strong> akan dihapus permanen dari daftar.
          </p>
        </Modal>
      )}
    </div>
  );
}
