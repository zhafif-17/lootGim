/**
 * Data dummy Tahap 1 — LootGim
 * Digunakan di seluruh halaman UI sebelum backend terhubung.
 * Semua nama, harga, dan deskripsi sesuai Bab 9 PRD.
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export interface DummySeller {
  id: number;
  name: string;
  slug: string;
  city: string;
  verified: boolean;
  status: "VERIFIED" | "PENDING" | "REJECTED" | "BLOCKED";
  rating: number;
  soldCount: number;
  balanceAvailable: number;
  balanceHeld: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
}

export interface DummyVariant {
  id: number;
  productId: number;
  name: string;
  price: number;
  isActive: boolean;
  stock: number;
  flashPrice?: number;
  flashEndsAt?: string; // ISO string
}

export interface DummyProduct {
  id: number;
  name: string;
  slug: string;
  catalogKey: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  warrantyDays: number;
  affiliateCommissionPercent: number;
  status: "DRAFT" | "ACTIVE" | "HIDDEN" | "REJECTED";
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  sellerVerified: boolean;
  variants: DummyVariant[];
}

export interface DummyBanner {
  id: number;
  title: string;
  subtitle: string;
  cta: { label: string; href: string };
  bgClass: string;
}

export interface DummyCategory {
  slug: string;
  name: string;
  productCount: number;
  commissionPercent: number;
}

export interface DummySponsorSlot {
  id: number;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  city: string;
  verified: boolean;
  rating: number;
  topProductNames: string[];
}

export interface DummyReview {
  id: number;
  productId: number;
  orderItemId: number;
  buyerName: string;
  rating: number;
  body: string;
  createdAt: string;
  status: "PUBLISHED" | "HIDDEN";
}

export interface DummyOrder {
  id: number;
  invoiceNo: string;
  orderType: "MARKETPLACE" | "TOPUP";
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  subtotal: number;
  discount: number;
  total: number;
  status: string;
  createdAt: string;
  items: DummyOrderItem[];
}

export interface DummyOrderItem {
  id: number;
  orderId: number;
  productName: string;
  variantName: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  platformFee: number;
  affiliateFee: number;
  sellerEarning: number;
  deliveredCode?: string;
  warrantyUntil?: string;
}

export interface DummyTopupProduct {
  id: number;
  buyerSkuCode: string;
  productName: string;
  brand: string;
  category: string;
  price: number;
  isActive: boolean;
}

export interface DummyBlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  metaDescription: string;
  coverUrl?: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string;
}

export interface DummyVoucher {
  id: number;
  code: string;
  value: number;
  minOrder: number;
  expiresAt: string;
  isActive: boolean;
}

export interface DummyAffiliate {
  id: number;
  userId: number;
  name: string;
  email: string;
  referralCode: string;
  balanceHeld: number;
  balanceAvailable: number;
}

export interface DummyWithdrawal {
  id: number;
  actorType: "SELLER" | "AFFILIATE";
  actorName: string;
  amount: number;
  method: string;
  destinationName: string;
  accountNumber: string;
  accountName: string;
  status: "REQUESTED" | "PAID" | "REJECTED";
  createdAt: string;
}

// ─── Sellers ────────────────────────────────────────────────────────────────

export const DUMMY_SELLERS: DummySeller[] = [
  {
    id: 1,
    name: "Gudang Akun Nusantara",
    slug: "gudang-akun-nusantara",
    city: "Jakarta",
    verified: true,
    status: "VERIFIED",
    rating: 4.8,
    soldCount: 1247,
    balanceAvailable: 2_340_000,
    balanceHeld: 510_000,
    bankName: "BCA",
    bankAccountNumber: "1234567890",
    bankAccountName: "Budi Santoso",
  },
  {
    id: 2,
    name: "Kios Voucher Dimas",
    slug: "kios-voucher-dimas",
    city: "Bandung",
    verified: true,
    status: "VERIFIED",
    rating: 4.6,
    soldCount: 834,
    balanceAvailable: 1_120_000,
    balanceHeld: 230_000,
    bankName: "Mandiri",
    bankAccountNumber: "0987654321",
    bankAccountName: "Dimas Prasetyo",
  },
  {
    id: 3,
    name: "Top Up Cepat Sinta",
    slug: "top-up-cepat-sinta",
    city: "Medan",
    verified: false,
    status: "PENDING",
    rating: 4.2,
    soldCount: 312,
    balanceAvailable: 487_000,
    balanceHeld: 95_000,
    bankName: "BNI",
    bankAccountNumber: "1122334455",
    bankAccountName: "Sinta Wulandari",
  },
];

// ─── Products ───────────────────────────────────────────────────────────────

// Flash sale berakhir 2 jam 47 menit dari waktu server diakses.
// Karena ini dummy, kita pakai fungsi yang dipanggil di server component.
export function getFlashSaleEnd(): string {
  const d = new Date();
  d.setHours(d.getHours() + 2);
  d.setMinutes(d.getMinutes() + 47);
  return d.toISOString();
}

export const DUMMY_PRODUCTS: DummyProduct[] = [
  {
    id: 1,
    name: "Langganan AI Premium 1 Bulan",
    slug: "langganan-ai-premium-1-bulan",
    catalogKey: "langganan-ai-premium-1-bulan-ai-tools",
    categorySlug: "ai-tools",
    categoryName: "AI & Tools",
    description:
      "Akses penuh ke layanan AI premium selama 30 hari. Cocok untuk pelajar, freelancer, dan kreator konten yang butuh alat AI tanpa langganan panjang. Kode dikirim otomatis setelah pembayaran berhasil.",
    warrantyDays: 30,
    affiliateCommissionPercent: 15,
    status: "ACTIVE",
    ratingAvg: 4.9,
    reviewCount: 128,
    soldCount: 523,
    sellerId: 1,
    sellerName: "Gudang Akun Nusantara",
    sellerSlug: "gudang-akun-nusantara",
    sellerVerified: true,
    variants: [
      { id: 101, productId: 1, name: "Paket Harian (7 hari)", price: 25_000, isActive: true, stock: 48 },
      { id: 102, productId: 1, name: "Paket Bulanan (30 hari)", price: 85_000, isActive: true, stock: 32 },
    ],
  },
  {
    id: 2,
    name: "Voucher Game 180 Diamond",
    slug: "voucher-game-180-diamond",
    catalogKey: "voucher-game-diamond-game",
    categorySlug: "game",
    categoryName: "Game",
    description:
      "Voucher resmi 180 Diamond untuk Mobile Legends. Kode dapat digunakan langsung di akun game Anda. Garansi kode aktif selama 7 hari sejak pembelian.",
    warrantyDays: 7,
    affiliateCommissionPercent: 10,
    status: "ACTIVE",
    ratingAvg: 4.7,
    reviewCount: 342,
    soldCount: 1842,
    sellerId: 2,
    sellerName: "Kios Voucher Dimas",
    sellerSlug: "kios-voucher-dimas",
    sellerVerified: true,
    variants: [
      {
        id: 201,
        productId: 2,
        name: "180 Diamond",
        price: 42_000,
        isActive: true,
        stock: 85,
        flashPrice: 35_000,
        flashEndsAt: "", // diisi dari getFlashSaleEnd() di runtime
      },
      { id: 202, productId: 2, name: "360 Diamond", price: 78_000, isActive: true, stock: 60 },
    ],
  },
  {
    id: 3,
    name: "Lisensi Office 2021 Original",
    slug: "lisensi-office-2021-original",
    catalogKey: "lisensi-office-2021-original-software",
    categorySlug: "software",
    categoryName: "Software",
    description:
      "Lisensi resmi Microsoft Office 2021 (Word, Excel, PowerPoint, Outlook) untuk 1 PC. Aktivasi online, garansi 1 tahun. Kode dikirim dalam 5 menit setelah pembayaran dikonfirmasi.",
    warrantyDays: 365,
    affiliateCommissionPercent: 12,
    status: "ACTIVE",
    ratingAvg: 4.8,
    reviewCount: 89,
    soldCount: 287,
    sellerId: 1,
    sellerName: "Gudang Akun Nusantara",
    sellerSlug: "gudang-akun-nusantara",
    sellerVerified: true,
    variants: [
      { id: 301, productId: 3, name: "1 PC", price: 150_000, isActive: true, stock: 25 },
      { id: 302, productId: 3, name: "1 PC + 1 MAC", price: 220_000, isActive: true, stock: 12 },
    ],
  },
  {
    id: 4,
    name: "Akun Streaming Musik 3 Bulan",
    slug: "akun-streaming-musik-3-bulan",
    catalogKey: "akun-streaming-musik-3-bulan-lainnya",
    categorySlug: "lainnya",
    categoryName: "Lainnya",
    description:
      "Akun streaming musik premium selama 90 hari. Nikmati jutaan lagu tanpa iklan di semua perangkat. Kode login dikirim ke email dalam 1 menit setelah bayar.",
    warrantyDays: 90,
    affiliateCommissionPercent: 15,
    status: "ACTIVE",
    ratingAvg: 4.5,
    reviewCount: 174,
    soldCount: 674,
    sellerId: 2,
    sellerName: "Kios Voucher Dimas",
    sellerSlug: "kios-voucher-dimas",
    sellerVerified: true,
    variants: [
      { id: 401, productId: 4, name: "3 Bulan", price: 58_000, isActive: true, stock: 40 },
      { id: 402, productId: 4, name: "6 Bulan", price: 108_000, isActive: true, stock: 22 },
    ],
  },
  {
    id: 5,
    name: "VPN Premium 1 Bulan",
    slug: "vpn-premium-1-bulan",
    catalogKey: "vpn-premium-1-bulan-software",
    categorySlug: "software",
    categoryName: "Software",
    description:
      "Akun VPN premium untuk mengakses internet aman dan tanpa batas. Server tersedia di 90 negara. Koneksi tidak terbatas, mendukung 5 perangkat sekaligus.",
    warrantyDays: 30,
    affiliateCommissionPercent: 18,
    status: "ACTIVE",
    ratingAvg: 4.6,
    reviewCount: 97,
    soldCount: 412,
    sellerId: 1,
    sellerName: "Gudang Akun Nusantara",
    sellerSlug: "gudang-akun-nusantara",
    sellerVerified: true,
    variants: [
      { id: 501, productId: 5, name: "1 Bulan", price: 65_000, isActive: true, stock: 55 },
      { id: 502, productId: 5, name: "3 Bulan", price: 175_000, isActive: true, stock: 30 },
    ],
  },
  {
    id: 6,
    name: "Akun ChatGPT Plus 1 Bulan",
    slug: "akun-chatgpt-plus-1-bulan",
    catalogKey: "akun-chatgpt-plus-1-bulan-ai-tools",
    categorySlug: "ai-tools",
    categoryName: "AI & Tools",
    description:
      "Akun ChatGPT Plus dengan akses ke GPT-4, DALL-E, dan fitur terbaru. Respons lebih cepat dan tidak terkena batas penggunaan harian. Siap pakai dalam 5 menit.",
    warrantyDays: 30,
    affiliateCommissionPercent: 15,
    status: "ACTIVE",
    ratingAvg: 4.9,
    reviewCount: 215,
    soldCount: 834,
    sellerId: 1,
    sellerName: "Gudang Akun Nusantara",
    sellerSlug: "gudang-akun-nusantara",
    sellerVerified: true,
    variants: [
      { id: 601, productId: 6, name: "1 Bulan", price: 95_000, isActive: true, stock: 18 },
    ],
  },
  {
    id: 7,
    name: "Paket Office 365 Personal 1 Tahun",
    slug: "paket-office-365-personal-1-tahun",
    catalogKey: "paket-office-365-personal-software",
    categorySlug: "software",
    categoryName: "Software",
    description:
      "Microsoft 365 Personal mencakup Word, Excel, PowerPoint, OneNote, dan 1 TB OneDrive. Tersedia di 1 PC/Mac dan 1 tablet. Pembaruan otomatis selama 1 tahun.",
    warrantyDays: 365,
    affiliateCommissionPercent: 12,
    status: "ACTIVE",
    ratingAvg: 4.7,
    reviewCount: 56,
    soldCount: 143,
    sellerId: 1,
    sellerName: "Gudang Akun Nusantara",
    sellerSlug: "gudang-akun-nusantara",
    sellerVerified: true,
    variants: [
      { id: 701, productId: 7, name: "1 Tahun", price: 185_000, isActive: true, stock: 10 },
    ],
  },
  {
    id: 8,
    name: "Voucher Game 360 Diamond",
    slug: "voucher-game-360-diamond",
    catalogKey: "voucher-game-diamond-game",
    categorySlug: "game",
    categoryName: "Game",
    description:
      "Voucher 360 Diamond untuk Mobile Legends. Harga terbaik, kode dikirim dalam 2 menit. Garansi kode aktif 7 hari.",
    warrantyDays: 7,
    affiliateCommissionPercent: 10,
    status: "ACTIVE",
    ratingAvg: 4.8,
    reviewCount: 198,
    soldCount: 956,
    sellerId: 2,
    sellerName: "Kios Voucher Dimas",
    sellerSlug: "kios-voucher-dimas",
    sellerVerified: true,
    variants: [
      { id: 801, productId: 8, name: "360 Diamond", price: 78_000, isActive: true, stock: 72 },
    ],
  },
];

// ─── Banners ─────────────────────────────────────────────────────────────────

export const DUMMY_BANNERS: DummyBanner[] = [
  {
    id: 1,
    title: "Kode dikirim 1 menit setelah bayar",
    subtitle:
      "Ribuan produk digital dari penjual terverifikasi. Beli sekarang, kode langsung masuk ke email Anda.",
    cta: { label: "Lihat katalog", href: "/katalog" },
    bgClass: "bg-brand-700",
  },
  {
    id: 2,
    title: "Top-up game otomatis. Refund bila gagal.",
    subtitle:
      "Pulsa, Token PLN, Mobile Legends, Free Fire — diproses langsung, dikembalikan otomatis jika transaksi gagal.",
    cta: { label: "Top-up sekarang", href: "/topup" },
    bgClass: "bg-brand-800",
  },
  {
    id: 3,
    title: "Jual produk digital? Buka toko gratis.",
    subtitle:
      "Pasang stok sekali, sistem kirim kode otomatis ke setiap pembeli. Tidak perlu proses manual.",
    cta: { label: "Daftar penjual", href: "/daftar/penjual" },
    bgClass: "bg-brand-900",
  },
];

// ─── Categories ──────────────────────────────────────────────────────────────

export const DUMMY_CATEGORIES: DummyCategory[] = [
  { slug: "ai-tools", name: "AI & Tools", productCount: 128, commissionPercent: 5 },
  { slug: "game", name: "Game", productCount: 342, commissionPercent: 5 },
  { slug: "software", name: "Software", productCount: 89, commissionPercent: 5 },
  { slug: "lainnya", name: "Lainnya", productCount: 56, commissionPercent: 5 },
];

// ─── Sponsor Slots ───────────────────────────────────────────────────────────

export const DUMMY_SPONSOR_SLOTS: DummySponsorSlot[] = [
  {
    id: 1,
    sellerId: 1,
    sellerName: "Gudang Akun Nusantara",
    sellerSlug: "gudang-akun-nusantara",
    city: "Jakarta",
    verified: true,
    rating: 4.8,
    topProductNames: ["Langganan AI Premium", "Lisensi Office 2021", "Akun ChatGPT Plus"],
  },
  {
    id: 2,
    sellerId: 2,
    sellerName: "Kios Voucher Dimas",
    sellerSlug: "kios-voucher-dimas",
    city: "Bandung",
    verified: true,
    rating: 4.6,
    topProductNames: ["Voucher Game Diamond", "Akun Streaming Musik"],
  },
];

// ─── Reviews ─────────────────────────────────────────────────────────────────

export const DUMMY_REVIEWS: DummyReview[] = [
  {
    id: 1,
    productId: 2,
    orderItemId: 11,
    buyerName: "Rizky P.",
    rating: 5,
    body: "Kode langsung masuk dua menit setelah bayar, penjual juga cepat balas chat.",
    createdAt: "2026-11-20T10:30:00Z",
    status: "PUBLISHED",
  },
  {
    id: 2,
    productId: 3,
    orderItemId: 12,
    buyerName: "Aulia R.",
    rating: 5,
    body: "Lisensi asli, sudah terverifikasi. Proses aktivasi mudah diikuti panduan dari penjual.",
    createdAt: "2026-11-18T14:15:00Z",
    status: "PUBLISHED",
  },
  {
    id: 3,
    productId: 1,
    orderItemId: 13,
    buyerName: "Dian K.",
    rating: 4,
    body: "Layanan bagus, kode masuk cepat. Harga bersaing dibanding yang lain.",
    createdAt: "2026-11-15T09:00:00Z",
    status: "PUBLISHED",
  },
  {
    id: 4,
    productId: 6,
    orderItemId: 14,
    buyerName: "Fajar M.",
    rating: 5,
    body: "Langsung bisa dipakai, performa lebih baik dari versi gratis. Harga terjangkau.",
    createdAt: "2026-11-22T16:45:00Z",
    status: "PUBLISHED",
  },
];

// ─── Orders ──────────────────────────────────────────────────────────────────

export const DUMMY_ORDERS: DummyOrder[] = [
  {
    id: 1,
    invoiceNo: "LG-260615-A7K9Q2",
    orderType: "MARKETPLACE",
    buyerName: "Rizky Pratama",
    buyerEmail: "rizky.pratama@contoh.id",
    buyerPhone: "081234567890",
    subtotal: 85_000,
    discount: 0,
    total: 85_000,
    status: "DELIVERED",
    createdAt: "2026-11-20T08:00:00Z",
    items: [
      {
        id: 11,
        orderId: 1,
        productName: "Langganan AI Premium 1 Bulan",
        variantName: "Paket Bulanan (30 hari)",
        qty: 1,
        unitPrice: 85_000,
        lineTotal: 85_000,
        platformFee: 4_250,
        affiliateFee: 0,
        sellerEarning: 80_750,
        deliveredCode: "GN-7K2P-9QWX-LM4T",
        warrantyUntil: "2026-12-20T08:00:00Z",
      },
    ],
  },
  {
    id: 2,
    invoiceNo: "LG-260616-M3TX8P",
    orderType: "MARKETPLACE",
    buyerName: "Aulia Ramadhani",
    buyerEmail: "aulia.r@contoh.id",
    buyerPhone: "085711223344",
    subtotal: 150_000,
    discount: 20_000,
    total: 130_000,
    status: "COMPLETED",
    createdAt: "2026-11-21T10:30:00Z",
    items: [
      {
        id: 12,
        orderId: 2,
        productName: "Lisensi Office 2021 Original",
        variantName: "1 PC",
        qty: 1,
        unitPrice: 150_000,
        lineTotal: 150_000,
        platformFee: 7_500,
        affiliateFee: 0,
        sellerEarning: 142_500,
        deliveredCode: "MSOF-2021-ABCD-EFGH-IJKL",
        warrantyUntil: "2027-11-21T10:30:00Z",
      },
    ],
  },
];

// ─── Top-up Products ─────────────────────────────────────────────────────────

export const DUMMY_TOPUP_PRODUCTS: DummyTopupProduct[] = [
  { id: 1, buyerSkuCode: "TSEL5", productName: "Pulsa Telkomsel 5.000", brand: "Telkomsel", category: "Pulsa", price: 6_000, isActive: true },
  { id: 2, buyerSkuCode: "TSEL10", productName: "Pulsa Telkomsel 10.000", brand: "Telkomsel", category: "Pulsa", price: 11_000, isActive: true },
  { id: 3, buyerSkuCode: "TSEL25", productName: "Pulsa Telkomsel 25.000", brand: "Telkomsel", category: "Pulsa", price: 26_000, isActive: true },
  { id: 4, buyerSkuCode: "TSEL50", productName: "Pulsa Telkomsel 50.000", brand: "Telkomsel", category: "Pulsa", price: 51_500, isActive: true },
  { id: 5, buyerSkuCode: "XL10", productName: "Pulsa XL 10.000", brand: "XL", category: "Pulsa", price: 11_000, isActive: true },
  { id: 6, buyerSkuCode: "XL25", productName: "Pulsa XL 25.000", brand: "XL", category: "Pulsa", price: 26_000, isActive: true },
  { id: 7, buyerSkuCode: "TSELDATA10", productName: "Paket Data Telkomsel 10GB/30 Hari", brand: "Telkomsel", category: "Paket Data", price: 65_000, isActive: true },
  { id: 8, buyerSkuCode: "XLDATA15", productName: "Paket Data XL 15GB/30 Hari", brand: "XL", category: "Paket Data", price: 75_000, isActive: true },
  { id: 9, buyerSkuCode: "PLN20", productName: "Token PLN 20.000", brand: "PLN", category: "Token PLN", price: 21_000, isActive: true },
  { id: 10, buyerSkuCode: "PLN50", productName: "Token PLN 50.000", brand: "PLN", category: "Token PLN", price: 51_000, isActive: true },
  { id: 11, buyerSkuCode: "PLN100", productName: "Token PLN 100.000", brand: "PLN", category: "Token PLN", price: 101_000, isActive: true },
  { id: 12, buyerSkuCode: "ML86", productName: "Mobile Legends 86 Diamond", brand: "Mobile Legends", category: "Top Up Game", price: 22_000, isActive: true },
  { id: 13, buyerSkuCode: "ML172", productName: "Mobile Legends 172 Diamond", brand: "Mobile Legends", category: "Top Up Game", price: 42_000, isActive: true },
  { id: 14, buyerSkuCode: "FF70", productName: "Free Fire 70 Diamond", brand: "Free Fire", category: "Top Up Game", price: 15_000, isActive: true },
  { id: 15, buyerSkuCode: "FF140", productName: "Free Fire 140 Diamond", brand: "Free Fire", category: "Top Up Game", price: 29_000, isActive: true },
];

// ─── Blog Posts ──────────────────────────────────────────────────────────────

export const DUMMY_BLOG_POSTS: DummyBlogPost[] = [
  {
    id: 1,
    title: "Cara Mengecek Keaslian Lisensi Software Sebelum Membeli",
    slug: "cara-mengecek-keaslian-lisensi-software",
    excerpt:
      "Membeli lisensi software dari reseller memang lebih murah, tapi banyak yang palsu. Pelajari cara memverifikasi keaslian lisensi sebelum Anda transfer uang.",
    body: `# Cara Mengecek Keaslian Lisensi Software Sebelum Membeli

Membeli lisensi software dari reseller bisa menghemat banyak uang. Namun risiko mendapatkan kode palsu atau kode yang sudah dipakai orang lain nyata adanya.

## 1. Beli dari penjual terverifikasi

Platform seperti LootGim memverifikasi identitas penjual sebelum memberi lencana "Terverifikasi". Kode dari penjual terverifikasi diproses secara otomatis dan dilindungi oleh garansi.

## 2. Cek format kode

Lisensi Microsoft Office biasanya berformat XXXXX-XXXXX-XXXXX-XXXXX-XXXXX (25 karakter). Jika kode yang dikirim tidak sesuai format ini, langsung ajukan klaim garansi.

## 3. Aktifkan segera setelah menerima kode

Jangan simpan kode terlalu lama. Aktifkan langsung setelah menerima. Masa garansi dihitung sejak pengiriman kode, bukan sejak aktivasi.

## 4. Simpan bukti pembelian

Simpan nomor invoice dan tangkapan layar halaman pesanan. Bukti ini diperlukan jika Anda mengajukan klaim garansi.

## Penutup

Pembelian dari marketplace yang memberi garansi dan melindungi dana pembeli dengan sistem escrow adalah pilihan paling aman untuk produk digital.`,
    metaDescription:
      "Panduan praktis mengecek keaslian lisensi software sebelum membeli dari reseller, termasuk format kode dan cara klaim garansi.",
    status: "PUBLISHED",
    publishedAt: "2026-11-15T08:00:00Z",
  },
  {
    id: 2,
    title: "Panduan Top-up Game Tanpa Salah ID",
    slug: "panduan-top-up-game-tanpa-salah-id",
    excerpt:
      "Salah memasukkan ID game saat top-up bisa berakibat diamond masuk ke akun orang lain. Ikuti panduan ini supaya top-up Anda selalu aman.",
    body: `# Panduan Top-up Game Tanpa Salah ID

Kesalahan paling umum saat top-up game adalah salah memasukkan ID pemain. Sekali dana masuk ke akun lain, sangat sulit untuk dikembalikan.

## Cara cari ID di Mobile Legends

1. Buka game Mobile Legends
2. Ketuk foto profil di pojok kiri atas
3. ID pemain terlihat di bawah nama akun, biasanya 8-9 digit angka
4. Server juga perlu diisi, biasanya tertulis (Server-ID) di bawah ID

## Cara cari ID di Free Fire

1. Buka game Free Fire
2. Ketuk foto profil di sudut kiri atas layar
3. UID tersedia di halaman profil

## Tips aman sebelum bayar

- Salin ID langsung dari game, jangan ketik manual
- Pastikan nama akun yang muncul di halaman konfirmasi sesuai nama akun Anda
- Jika nama akun tidak muncul, periksa kembali ID yang diisi

## Jika terlanjur salah ID

Pada platform dengan sistem escrow seperti LootGim, pembayaran belum masuk ke penjual sampai transaksi dikonfirmasi berhasil. Segera hubungi layanan bantuan dengan nomor invoice Anda.`,
    metaDescription:
      "Cara mencari ID pemain di Mobile Legends dan Free Fire, serta tips aman agar top-up tidak salah masuk ke akun lain.",
    status: "PUBLISHED",
    publishedAt: "2026-11-20T10:00:00Z",
  },
];

// ─── Vouchers ────────────────────────────────────────────────────────────────

export const DUMMY_VOUCHERS: DummyVoucher[] = [
  {
    id: 1,
    code: "NEWUSER10",
    value: 10_000,
    minOrder: 50_000,
    expiresAt: "2026-12-31T23:59:59Z",
    isActive: true,
  },
  {
    id: 2,
    code: "HARBOLNAS25",
    value: 25_000,
    minOrder: 100_000,
    expiresAt: "2026-11-30T23:59:59Z",
    isActive: true,
  },
];

// ─── Affiliates ──────────────────────────────────────────────────────────────

export const DUMMY_AFFILIATES: DummyAffiliate[] = [
  {
    id: 1,
    userId: 10,
    name: "Kreator Kopi Digital",
    email: "kopidigital@contoh.id",
    referralCode: "KOPIDIG7",
    balanceHeld: 125_000,
    balanceAvailable: 340_000,
  },
  {
    id: 2,
    userId: 11,
    name: "Admin Grup Gamers Bekasi",
    email: "gambek@contoh.id",
    referralCode: "GAMBEK21",
    balanceHeld: 87_000,
    balanceAvailable: 215_000,
  },
];

// ─── Withdrawals ─────────────────────────────────────────────────────────────

export const DUMMY_WITHDRAWALS: DummyWithdrawal[] = [
  {
    id: 1,
    actorType: "SELLER",
    actorName: "Gudang Akun Nusantara",
    amount: 500_000,
    method: "bank",
    destinationName: "BCA",
    accountNumber: "1234567890",
    accountName: "Budi Santoso",
    status: "REQUESTED",
    createdAt: "2026-11-25T07:00:00Z",
  },
  {
    id: 2,
    actorType: "AFFILIATE",
    actorName: "Kreator Kopi Digital",
    amount: 200_000,
    method: "bank",
    destinationName: "Mandiri",
    accountNumber: "9988776655",
    accountName: "Kreator Kopi Digital",
    status: "PAID",
    createdAt: "2026-11-22T09:30:00Z",
  },
];

