import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { DUMMY_SELLERS, DUMMY_AFFILIATES } from "@/lib/dummy-data";
import { formatRupiah } from "@/lib/utils";
import { Trophy, Medal, ShieldCheck, TrendingUp, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Leaderboard Penjual & Affiliate | LootGim",
  description:
    "Peringkat 10 penjual teratas dan affiliate terbaik dengan transaksi tertinggi di LootGim bulan ini.",
};

// Expand dummy lists up to 10 mock entries if array has fewer items
const extendedSellers = [
  ...DUMMY_SELLERS,
  {
    id: 4,
    name: "Toko Digital Mas Dani",
    slug: "toko-digital-mas-dani",
    city: "Surabaya",
    verified: true,
    status: "VERIFIED" as const,
    rating: 4.7,
    soldCount: 290,
    balanceAvailable: 310000,
    balanceHeld: 45000,
    bankName: "BCA",
    bankAccountNumber: "11223344",
    bankAccountName: "Dani",
  },
  {
    id: 5,
    name: "Fast Vouchers ID",
    slug: "fast-vouchers-id",
    city: "Semarang",
    verified: true,
    status: "VERIFIED" as const,
    rating: 4.6,
    soldCount: 245,
    balanceAvailable: 240000,
    balanceHeld: 32000,
    bankName: "Mandiri",
    bankAccountNumber: "22334455",
    bankAccountName: "Fast",
  },
  {
    id: 6,
    name: "Akun Express Official",
    slug: "akun-express-official",
    city: "Yogyakarta",
    verified: true,
    status: "VERIFIED" as const,
    rating: 4.8,
    soldCount: 210,
    balanceAvailable: 190000,
    balanceHeld: 25000,
    bankName: "BCA",
    bankAccountNumber: "33445566",
    bankAccountName: "Express",
  },
  {
    id: 7,
    name: "Software Lab Id",
    slug: "software-lab-id",
    city: "Malang",
    verified: false,
    status: "VERIFIED" as const,
    rating: 4.5,
    soldCount: 178,
    balanceAvailable: 140000,
    balanceHeld: 15000,
    bankName: "BRI",
    bankAccountNumber: "44556677",
    bankAccountName: "Lab",
  },
  {
    id: 8,
    name: "Gaming Hub Solo",
    slug: "gaming-hub-solo",
    city: "Surakarta",
    verified: true,
    status: "VERIFIED" as const,
    rating: 4.7,
    soldCount: 152,
    balanceAvailable: 110000,
    balanceHeld: 12000,
    bankName: "BNI",
    bankAccountNumber: "55667788",
    bankAccountName: "Solo",
  },
  {
    id: 9,
    name: "Tools Pro Nusantara",
    slug: "tools-pro-nusantara",
    city: "Tangerang",
    verified: false,
    status: "VERIFIED" as const,
    rating: 4.4,
    soldCount: 130,
    balanceAvailable: 95000,
    balanceHeld: 10000,
    bankName: "BCA",
    bankAccountNumber: "66778899",
    bankAccountName: "Tools",
  },
  {
    id: 10,
    name: "Voucher Kilat Murah",
    slug: "voucher-kilat-murah",
    city: "Depok",
    verified: true,
    status: "VERIFIED" as const,
    rating: 4.5,
    soldCount: 114,
    balanceAvailable: 80000,
    balanceHeld: 8000,
    bankName: "Mandiri",
    bankAccountNumber: "77889900",
    bankAccountName: "Kilat",
  },
].sort((a, b) => b.soldCount - a.soldCount).slice(0, 10);

const extendedAffiliates = [
  ...DUMMY_AFFILIATES,
  { id: 3, userId: 12, name: "DiskonGame Telegram", email: "diskon@contoh.id", referralCode: "DISKON88", balanceHeld: 50000, balanceAvailable: 180000 },
  { id: 4, userId: 13, name: "Bang Fikri Review Tech", email: "fikri@contoh.id", referralCode: "FIKRITECH", balanceHeld: 40000, balanceAvailable: 154000 },
  { id: 5, userId: 14, name: "Komunitas Desain UIID", email: "uiid@contoh.id", referralCode: "UIIDDESAIN", balanceHeld: 35000, balanceAvailable: 132000 },
  { id: 6, userId: 15, name: "Gamer Santuy ID", email: "santuy@contoh.id", referralCode: "SANTUYGIM", balanceHeld: 25000, balanceAvailable: 110000 },
  { id: 7, userId: 16, name: "Coding Murah ID", email: "coding@contoh.id", referralCode: "CODEID99", balanceHeld: 20000, balanceAvailable: 95000 },
  { id: 8, userId: 17, name: "Voucher Gratisan Bot", email: "bot@contoh.id", referralCode: "VCRGRATIS", balanceHeld: 18000, balanceAvailable: 88000 },
  { id: 9, userId: 18, name: "Alat AI Mahasiswa", email: "aiuniv@contoh.id", referralCode: "AIMHSW10", balanceHeld: 12000, balanceAvailable: 74000 },
  { id: 10, userId: 19, name: "Software Indie Finder", email: "indie@contoh.id", referralCode: "INDIEPRO", balanceHeld: 8000, balanceAvailable: 62000 },
].sort((a, b) => (b.balanceAvailable + b.balanceHeld) - (a.balanceAvailable + a.balanceHeld)).slice(0, 10);

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-bold text-xs" aria-label="Juara 1">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-slate-700 font-bold text-xs" aria-label="Juara 2">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-50 text-amber-800 font-bold text-xs" aria-label="Juara 3">
        3
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 items-center justify-center text-text-secondary font-medium text-xs">
      {rank}
    </span>
  );
}

export default function LeaderboardPage() {
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center max-w-2xl mx-auto">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700 mb-3">
          <Trophy size={24} />
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
          Leaderboard LootGim
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          Apresiasi untuk 10 penjual terpercaya dan mitra affiliate berkinerja terbaik periode bulan ini.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Top 10 Sellers */}
        <section
          aria-labelledby="sellers-leaderboard-heading"
          className="rounded-card border border-surface-border bg-surface-card p-5 sm:p-6 shadow-card"
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-surface-border">
            <Medal size={20} className="text-brand-700" />
            <h2 id="sellers-leaderboard-heading" className="text-base font-bold text-text-primary">
              Top 10 Penjual Terlaris
            </h2>
          </div>

          {/* Mobile list (< sm) */}
          <ul className="divide-y divide-surface-border sm:hidden" role="list">
            {extendedSellers.map((seller, idx) => (
              <li key={seller.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                <RankBadge rank={idx + 1} />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/toko/${seller.slug}`}
                    className="text-sm font-medium text-text-primary hover:text-brand-700 flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-brand-700 rounded"
                  >
                    <span className="truncate">{seller.name}</span>
                    {seller.verified && (
                      <ShieldCheck size={14} className="text-status-info shrink-0" aria-label="Terverifikasi" />
                    )}
                  </Link>
                  <p className="text-xs text-text-secondary">{seller.city}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-sm font-bold text-brand-700 tabular-nums">
                    {seller.soldCount.toLocaleString("id-ID")}
                  </span>
                  <span className="block text-[11px] text-text-secondary">terjual</span>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop/Tablet table (>= sm) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-sm" role="table">
              <thead>
                <tr className="border-b border-surface-border text-xs text-text-secondary font-medium">
                  <th scope="col" className="py-2.5 px-2 text-center w-10">#</th>
                  <th scope="col" className="py-2.5 px-3">Toko</th>
                  <th scope="col" className="py-2.5 px-3">Kota</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Terjual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {extendedSellers.map((seller, idx) => (
                  <tr key={seller.id} className="hover:bg-surface-bg/50 transition-colors">
                    <td className="py-3 px-2 text-center">
                      <div className="flex justify-center">
                        <RankBadge rank={idx + 1} />
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <Link
                        href={`/toko/${seller.slug}`}
                        className="font-medium text-text-primary hover:text-brand-700 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-brand-700 rounded"
                      >
                        {seller.name}
                        {seller.verified && (
                          <ShieldCheck size={14} className="text-status-info shrink-0" aria-label="Terverifikasi" />
                        )}
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-text-secondary text-xs">
                      {seller.city}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-brand-700 tabular-nums">
                      {seller.soldCount.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Top 10 Affiliates */}
        <section
          aria-labelledby="affiliates-leaderboard-heading"
          className="rounded-card border border-surface-border bg-surface-card p-5 sm:p-6 shadow-card"
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-surface-border">
            <TrendingUp size={20} className="text-brand-700" />
            <h2 id="affiliates-leaderboard-heading" className="text-base font-bold text-text-primary">
              Top 10 Mitra Affiliate
            </h2>
          </div>

          {/* Mobile list (< sm) */}
          <ul className="divide-y divide-surface-border sm:hidden" role="list">
            {extendedAffiliates.map((aff, idx) => {
              const totalEarned = aff.balanceAvailable + aff.balanceHeld;
              return (
                <li key={aff.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                  <RankBadge rank={idx + 1} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text-primary truncate">{aff.name}</p>
                    <p className="font-mono text-xs text-text-secondary">{aff.referralCode}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-sm font-bold text-brand-700 tabular-nums">
                      {formatRupiah(totalEarned)}
                    </span>
                    <span className="block text-[11px] text-text-secondary">komisi</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop/Tablet table (>= sm) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-sm" role="table">
              <thead>
                <tr className="border-b border-surface-border text-xs text-text-secondary font-medium">
                  <th scope="col" className="py-2.5 px-2 text-center w-10">#</th>
                  <th scope="col" className="py-2.5 px-3">Mitra</th>
                  <th scope="col" className="py-2.5 px-3">Kode Ref</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Komisi Diterima</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {extendedAffiliates.map((aff, idx) => {
                  const totalEarned = aff.balanceAvailable + aff.balanceHeld;
                  return (
                    <tr key={aff.id} className="hover:bg-surface-bg/50 transition-colors">
                      <td className="py-3 px-2 text-center">
                        <div className="flex justify-center">
                          <RankBadge rank={idx + 1} />
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-text-primary">
                        {aff.name}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-text-secondary">
                        {aff.referralCode}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-brand-700 tabular-nums">
                        {formatRupiah(totalEarned)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* CTA Box */}
      <div className="mt-10 rounded-card border border-surface-border bg-brand-50/50 p-6 sm:p-8 text-center flex flex-col items-center">
        <h2 className="text-lg font-bold text-text-primary mb-2">
          Ingin Masuk ke Jajaran Terbaik LootGim?
        </h2>
        <p className="text-sm text-text-secondary max-w-md mb-5 leading-relaxed">
          Mulai jual produk digitalmu atau bagikan tautan referral untuk mendapatkan komisi hingga 15% setiap transaksi.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link
            href="/daftar/penjual"
            className="rounded-btn bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            Buka Toko Gratis
          </Link>
          <Link
            href="/daftar/affiliate"
            className="rounded-btn border border-brand-700 bg-surface-card px-5 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 cursor-pointer"
          >
            Daftar Affiliate
          </Link>
        </div>
      </div>
    </div>
  );
}

