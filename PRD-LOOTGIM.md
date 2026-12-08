# LootGim

---

## 1. Ringkasan & Tujuan Aplikasi

_Bagian ini menjelaskan gambaran umum proyek agar dipahami bersama oleh pemilik ide/klien dan tim pengembang._

- **Nama Aplikasi**: LootGim
- **Penjelasan Singkat**: LootGim adalah marketplace produk digital multi-penjual (akun langganan, kode voucher, lisensi software, dan API key) yang dilengkapi toko top-up otomatis untuk pulsa, token PLN, dan voucher game. Dana pembeli ditahan platform sampai pesanan diterima sehingga pembeli terlindungi dari penipuan.
- **Masalah yang Diselesaikan**:
  - Pembeli sulit menemukan produk digital yang murah, cepat dikirim, dan terpercaya karena tersebar di banyak grup Telegram dan WhatsApp tanpa jaminan.
  - Penjual kecil tidak punya etalase dan sistem pembayaran otomatis untuk menjual produk digital.
  - Pembeli takut mentransfer uang ke penjual yang belum dikenal, dan tidak ada jalur resmi untuk klaim garansi atau sengketa.
  - Pemilik toko top-up harus memproses pesanan pulsa dan token PLN secara manual.
  - Affiliator (content creator dan admin grup) tidak punya cara resmi untuk mendapatkan komisi dari link referral.
- **Pengguna Aplikasi**:
  - Pembeli (gamer, pelajar, mahasiswa, freelancer, kreator konten, pemilik UMKM): butuh produk murah, cepat, dan aman. Pembeli dapat membeli tanpa membuat akun.
  - Penjual (reseller produk digital, pemilik toko top-up, penyedia jasa digital): butuh etalase gratis, pembeli siap pakai, dan pembayaran otomatis.
  - Affiliator (content creator, admin grup Telegram atau WA, influencer kecil): butuh komisi dari link referral yang bisa ditarik.
  - Admin (pemilik platform): butuh alat untuk memverifikasi penjual, menangani sengketa, mengatur komisi, memantau keuangan, dan mengelola banner serta flash sale.
- **Target Keberhasilan**:
  - Pembeli dapat menyelesaikan pembelian produk digital dari katalog sampai kode atau akun tampil di layar tanpa bantuan admin.
  - Dana penjual tidak cair sebelum pesanan diterima pembeli atau masa tunggu escrow habis.
  - Setiap transaksi top-up yang gagal diproses dikembalikan otomatis ke pembeli.
  - Penjual dapat memasang produk dan stok sendiri tanpa bantuan admin.
  - Pembeli dapat mengecek status invoice tanpa login.

---

## 2. Batasan Pembuatan Sistem (Versi Awal MVP)

_Menegaskan fitur apa yang dikerjakan di versi awal dan apa yang sengaja ditunda agar aplikasi cepat selesai dan tidak membengkak (mencegah scope creep)._

### Yang Dikerjakan:

- Katalog dengan kategori, filter harga, rating, dan sorting (terlaris, termurah, terbaru).
- Halaman produk dengan beberapa penjual untuk satu produk, harga dibandingkan, ulasan, jumlah terjual, dan garansi.
- Keranjang dan checkout.
- Pembayaran lewat QRIS, VA, e-wallet (melalui Midtrans), dan kode voucher.
- Dana ditahan (escrow): pembeli mengonfirmasi "diterima", dan dana otomatis cair ke penjual setelah 48 jam jika tidak ada komplain.
- Pengiriman otomatis akun, kode, atau token langsung tampil setelah pembayaran berhasil.
- Cek status invoice tanpa login (cukup memasukkan nomor invoice).
- Klaim garansi dengan unggah bukti, respons penjual, dan mediasi admin jika terjadi sengketa.
- Chat pembeli dan penjual sebelum membeli.
- Flash sale dengan hitung mundur, diatur penjual per produk.
- Notifikasi lewat email atau WhatsApp.
- Mode gelap dan mode terang, serta multi bahasa (Indonesia dan Inggris).
- Pendaftaran dan verifikasi toko dengan KTP atau rekening, dengan lencana "verified" untuk toko yang lolos verifikasi.
- Manajemen produk: tambah varian, harga, stok, dan deskripsi.
- Stok otomatis: penjual mengunggah daftar akun atau kode, dan sistem mengirim satu per pembeli.
- Dashboard penjualan: pesanan, omzet, saldo tertahan, dan saldo yang bisa ditarik.
- Penarikan dana ke rekening bank atau e-wallet.
- Iklan atau sponsor agar toko tampil di toko unggulan.
- Integrasi supplier PPOB Digiflazz untuk pulsa, paket data, token PLN, dan top-up game.
- Input ID game atau nomor, bayar, dan pesanan diproses otomatis. Refund otomatis bila transaksi top-up gagal.
- Link referral dengan cookie 7 hari dan komisi 10 sampai 20 persen yang diatur penjual, serta saldo affiliate yang bisa ditarik.
- Leaderboard penjual dan affiliator terbaik mingguan.
- Blog untuk SEO agar mendapat trafik dari Google.
- Admin: verifikasi dan blokir penjual, mediasi sengketa dan klaim garansi, pengaturan komisi platform per kategori, moderasi produk dan ulasan.
- Admin: laporan keuangan (total transaksi, komisi, penarikan, dan refund), pengelolaan banner, flash sale, dan toko sponsor.
- Pendukung mutlak agar fitur di atas bisa berjalan: login dan daftar untuk penjual, affiliator, dan admin (pembeli tidak perlu akun); pengelolaan kode voucher oleh admin agar fitur kode voucher bisa dipakai; pengelolaan blog oleh admin agar fitur blog bisa diisi.

### Yang Tidak Dikerjakan di Versi Awal:

- Aplikasi mobile (Android dan iOS) walaupun disebut di dokumen ide.
- Akun pembeli (registrasi dan login pembeli). Pembeli cukup memakai email dan nomor invoice.
- Pembayaran lewat gateway selain Midtrans.
- Supplier PPOB selain Digiflazz.
- Bahasa selain Indonesia dan Inggris.
- Penarikan dana yang diproses otomatis oleh sistem ke rekening bank atau e-wallet. Admin memproses penarikan secara manual lalu menandainya selesai.
- Semua fitur di luar daftar Yang Dikerjakan.

---

## 3. Daftar Halaman & Struktur Menu (Pages & Routing)

_Daftar lengkap halaman yang harus dibuat, dikelompokkan berdasarkan area atau peran pengguna (Role)._

### A. Area Publik (Tanpa Login)

- `/` (Beranda): banner aktif, flash sale yang sedang berjalan dengan hitung mundur, daftar kategori, toko unggulan (sponsor), dan produk terlaris.
- `/katalog` (Katalog): daftar produk marketplace dengan filter harga, rating, dan sorting (terlaris, termurah, terbaru).
- `/katalog/[kategori]` (Katalog per Kategori): produk dalam satu kategori, memakai filter dan sorting yang sama.
- `/produk/[slug]` (Detail Produk): penjual untuk produk ini dibandingkan harganya, flash sale, varian, garansi, ulasan, jumlah terjual, dan tombol chat penjual.
- `/toko/[slug]` (Halaman Toko): profil toko penjual, lencana verified, dan daftar produk aktif toko tersebut.
- `/keranjang` (Keranjang): daftar item yang dipilih pembeli, disimpan di browser.
- `/checkout` (Checkout): isi nama, email, nomor WhatsApp, kode voucher, lalu bayar.
- `/pembayaran/[invoice]` (Pembayaran): status pembayaran dan jendela pembayaran Midtrans (QRIS, VA, atau e-wallet).
- `/cek-invoice` (Cek Invoice): input nomor invoice untuk melihat status pesanan tanpa login.
- `/pesanan/[invoice]` (Detail Pesanan): kode, akun, atau token yang terkirim; tombol konfirmasi diterima; form klaim garansi; ulasan. Halaman ini hanya dapat dibuka dengan tautan akses dari email atau halaman pembayaran.
- `/chat/[token]` (Chat Pembeli): percakapan antara pembeli dan penjual. Dibuka lewat tautan akses.
- `/topup` (Top-up): daftar kategori top-up (Pulsa, Paket Data, Token PLN, Top Up Game).
- `/topup/[kategori]` (Daftar Produk Top-up): produk top-up per kategori dengan harga dari supplier.
- `/topup/[kategori]/[sku]` (Form Top-up): input ID game atau nomor tujuan, lalu bayar.
- `/leaderboard` (Leaderboard Mingguan): daftar penjual dan affiliator terbaik minggu berjalan.
- `/blog` (Daftar Blog): daftar artikel yang sudah terbit.
- `/blog/[slug]` (Artikel Blog): isi artikel dengan metadata SEO.
- `/masuk` (Masuk): login penjual, affiliator, dan admin.
- `/daftar/penjual` (Daftar Penjual): pendaftaran akun penjual dan pengisian data toko.
- `/daftar/affiliate` (Daftar Affiliator): pendaftaran akun affiliator.

### B. Area Penjual (Login Penjual)

- `/penjual` (Dashboard Penjual): ringkasan pesanan, omzet, saldo tertahan, dan saldo yang bisa ditarik.
- `/penjual/verifikasi` (Verifikasi Toko): unggah KTP atau isi data rekening, dan lihat status verifikasi.
- `/penjual/produk` (Daftar Produk Penjual): daftar produk milik penjual dengan status masing-masing.
- `/penjual/produk/baru` (Tambah Produk): form nama, kategori, deskripsi, garansi, dan komisi affiliate.
- `/penjual/produk/[id]` (Edit Produk dan Varian): ubah data produk, tambah varian, harga, dan status aktif varian.
- `/penjual/produk/[id]/stok` (Stok Otomatis): unggah daftar kode per baris untuk varian, dan lihat jumlah stok tersedia.
- `/penjual/pesanan` (Pesanan Penjual): daftar pesanan yang masuk ke toko.
- `/penjual/klaim` (Klaim Garansi): daftar klaim yang masuk dan formulir respons penjual.
- `/penjual/chat` (Chat Penjual): daftar percakapan dengan pembeli dan kolom balasan.
- `/penjual/flash-sale` (Flash Sale Penjual): atur harga flash sale per varian dan periode waktu.
- `/penjual/iklan` (Iklan dan Sponsor): ajukan periode tayang toko di toko unggulan.
- `/penjual/penarikan` (Penarikan Dana): ajukan penarikan saldo ke bank atau e-wallet dan lihat riwayat status.

### C. Area Affiliator (Login Affiliator)

- `/affiliate` (Dashboard Affiliator): link referral, daftar klik dan pesanan dari link, saldo tertahan, saldo yang bisa ditarik, dan form penarikan saldo.

### D. Area Admin (Login Admin)

- `/admin` (Dashboard Admin): ringkasan jumlah penjual menunggu verifikasi, klaim terbuka, dan penarikan menunggu proses.
- `/admin/penjual` (Verifikasi dan Blokir Penjual): setujui, tolak, atau blokir penjual.
- `/admin/sengketa` (Mediasi Sengketa): daftar klaim yang dieskalasi dan keputusan admin.
- `/admin/komisi` (Komisi per Kategori): atur persentase komisi platform untuk setiap kategori.
- `/admin/moderasi` (Moderasi Produk dan Ulasan): ubah status produk dan ulasan.
- `/admin/keuangan` (Laporan Keuangan): ringkasan transaksi, komisi, penarikan, dan refund, serta proses penarikan dana.
- `/admin/banner` (Kelola Banner): tambah, ubah, dan nonaktifkan banner beranda.
- `/admin/flash-sale` (Kelola Flash Sale): nonaktifkan flash sale yang bermasalah.
- `/admin/sponsor` (Toko Sponsor): aktifkan atau tolak pengajuan iklan penjual.
- `/admin/voucher` (Kode Voucher): buat dan nonaktifkan kode voucher pembeli.
- `/admin/blog` (Kelola Blog): tulis, ubah, dan terbitkan artikel blog.

---

## 4. Pedoman UI/UX & Design System

_Panduan visual konkret agar AI coding assistant tidak membuat UI yang kaku atau default._

- **Skema Warna**: Brand utama hijau tosca gelap, HEX `#0F625C` (brand-700). Skala turunan: 50 `#EFF9F8`, 100 `#D5F0EC`, 200 `#A9E1DA`, 300 `#74CCC2`, 400 `#3FB1A6`, 500 `#1F968C`, 600 `#137A72`, 700 `#0F625C`, 800 `#0C4F4B`, 900 `#083A37`. Netral dengan tint hijau: latar terang `#F5F8F7`, permukaan kartu `#FFFFFF`, garis pemisah `#DDE6E4`, teks utama `#13201F`, teks sekunder `#4B5D5B`. Mode gelap: latar `#0E1615`, permukaan `#162221`, garis `#2A3A38`, teks utama `#E8F1EF`. Warna status hanya untuk status: sukses `#15803D`, peringatan `#B45309`, error `#B91C1C`, info memakai brand-600.
- **Tipografi**: Satu keluarga font, Plus Jakarta Sans (bobot 500 dan 700) untuk heading dan body. Font monospace JetBrains Mono khusus untuk nomor invoice, kode produk, dan kode stok. Heading desktop H1 48px, H2 32px, H3 22px. Body 16px, line-height 1.6, panjang baris maksimal sekitar 70 karakter. Caption dan label 14px.
- **Aturan Komponen**: Radius tombol 8px, radius kartu 12px, radius input 8px. Bayangan hanya satu token halus untuk kartu (`0 1px 2px rgba(0,0,0,0.06)`). Tombol tanpa bayangan. Hover hanya pada elemen yang bisa diklik (tombol, tautan, baris tabel yang bisa dibuka). Setiap tombol utama memakai warna brand-700 dengan teks putih.
- **Nuansa & Vibe**: Etalase digital yang rapi seperti toko kunci di pasar: harga terlihat jelas, status pesanan mudah dibaca, dan tidak ada elemen yang berteriak saat pembeli mengambil keputusan membayar.
- **Larangan UI (tell khas desain buatan AI)**: tulis ulang daftar berikut sebagai aturan untuk proyek ini:
  - Jangan pakai gradien ungu-biru, gradien teks (bg-clip-text), atau glow neon sebagai gaya default. Ganti dengan: isi solid dari warna brand proyek; gradien hanya bila memang bagian identitas brand.
  - Jangan menambah warna aksen kedua atau warna berbeda di tiap section. Ganti dengan: satu warna brand proyek beserta skala turunannya (50 sampai 900); warna lain hanya untuk status nyata (sukses, peringatan, error).
  - Jangan pakai ukuran judul dan body yang nyaris sama atau terlalu banyak ukuran. Ganti dengan: lompatan ukuran tegas (H1 desktop sekitar 3x body), body 16 sampai 18px, line-height sekitar 1.6, maksimal sekitar 70 karakter per baris.
  - Jangan menyusun fitur sebagai 3 kartu identik (ikon dalam kotak, judul, 2 baris teks) di grid sama besar. Ganti dengan: grid asimetris (1 besar + 2 kecil), daftar tanpa kartu, atau kartu berisi screenshot atau output nyata. Pada halaman produk, daftar penjual ditampilkan sebagai tabel perbandingan harga.
  - Jangan pakai emoji atau ikon sparkle sebagai ikon fitur atau penanda 'AI'. Ganti dengan: satu set ikon yang konsisten (Lucide) dengan makna yang sesuai.
  - Jangan membuat terminal, editor kode, atau dashboard palsu dari div kosong sebagai ilustrasi. Ganti dengan: screenshot asli, komponen yang benar-benar berfungsi, atau placeholder netral yang jelas terlihat sebagai placeholder.
  - Jangan pakai kata pengisi seperti Revolusioner, Seamless, Unlock, Elevate, Unleash, atau 'Tingkatkan produktivitasmu'. Ganti dengan: kata kerja konkret + hasil spesifik (mis. 'Kode dikirim 1 menit setelah bayar').
  - Jangan pakai em-dash atau en-dash di teks UI (judul, tombol, label, body). Ganti dengan: tanda hubung biasa, koma, titik dua, kurung, atau pecah jadi dua kalimat.
  - Jangan pakai Lorem Ipsum, nama generik (John Doe), avatar inisial, atau angka palsu yang terlalu presisi (99,99%, 10k+). Ganti dengan: data dummy realistis dan beragam sesuai pengguna proyek; angka di halaman publik hanya dari data asli.
  - Jangan memaksakan animasi ke semua pengguna. Ganti dengan: setiap animasi punya fallback prefers-reduced-motion yang tampil statis atau instan.
  - Jangan hanya mendesain kondisi ideal saat data lengkap. Ganti dengan: setiap komponen interaktif punya state hover, focus yang terlihat, active, disabled, loading, empty, dan error.

---

## 5. Pembagian Hak Akses Pengguna

_Tabel hak akses yang menentukan siapa saja yang boleh melihat, mengedit, atau mengelola data._
| Menu / Halaman | Publik (Tanpa Login) | Penjual (Login) | Affiliator (Login) | Admin (Login) |
| :--- | :---: | :---: | :---: | :---: |
| Katalog, Produk, Toko, Top-up, Leaderboard, Blog | Ya | Ya | Ya | Ya |
| Keranjang, Checkout, Pembayaran, Cek Invoice | Ya | Ya | Ya | Ya |
| Detail Pesanan dan Chat Pembeli (via tautan akses) | Ya | Ya | Ya | Ya |
| Dashboard Penjual dan kelola produk, stok, flash sale, iklan | Tidak | Ya (toko sendiri) | Tidak | Ya (pantau) |
| Penarikan dana penjual | Tidak | Ya (saldo sendiri) | Tidak | Ya (proses) |
| Dashboard Affiliator dan penarikan saldo affiliate | Tidak | Tidak | Ya (saldo sendiri) | Ya (proses) |
| Verifikasi, blokir penjual, mediasi sengketa | Tidak | Tidak | Tidak | Ya |
| Komisi kategori, moderasi, banner, flash sale admin, sponsor | Tidak | Tidak | Tidak | Ya |
| Laporan keuangan dan kode voucher | Tidak | Tidak | Tidak | Ya |
| Kelola blog | Tidak | Tidak | Tidak | Ya |

Pembeli tidak memiliki akun. Pembeli hanya berinteraksi melalui invoice, email, dan tautan akses yang dikirim sistem.

---

## 6. Alur Kerja dan Fitur Utama

_Menjelaskan cara kerja setiap fitur utama dalam bahasa yang mudah dipahami serta aturan logikanya._

Istilah yang dipakai di seluruh bab ini:

- Status pesanan (order status): `pending_payment` (menunggu bayar), `paid` (sudah dibayar), `delivered` (kode sudah terkirim, dana ditahan), `completed` (selesai, dana cair ke saldo tersedia), `disputed` (sedang sengketa atau klaim), `refunded` (dikembalikan ke pembeli), `failed` (pembayaran gagal), `expired` (pembayaran kedaluwarsa).
- Nomor invoice: format `LG-YYMMDD-XXXXXX` dengan 6 karakter huruf besar dan angka tanpa karakter yang mirip (tanpa 0, O, 1, I). Contoh: `LG-260615-A7K9Q2`.
- Harga disimpan dalam rupiah bulat tanpa desimal.
- Rentang komisi affiliate per produk: 10 sampai 20 persen dari harga produk.
- Kode voucher pembeli berbentuk nominal tetap (potongan rupiah).

### A. Katalog dengan Kategori, Filter Harga, Rating, dan Sorting

1. **Cara Kerja**: Pembeli membuka `/katalog`, memilih kategori (AI & Tools, Game, Software, Lainnya), lalu memilih rentang harga, rating minimum, dan urutan (terlaris, termurah, terbaru). Hasil langsung diperbarui tanpa memuat ulang halaman. Setiap kartu produk menampilkan harga terendah dari penjual aktif, rating, dan jumlah terjual.
2. **Aturan Sistem**:

- Kategori ada di tabel `categories` dengan tipe `MARKETPLACE`. Kategori top-up tidak tampil di katalog.
- Hanya produk dengan status `ACTIVE` dan milik penjual berstatus `VERIFIED` yang tampil.
- Filter rating memakai `rating_avg` dari produk. Produk tanpa ulasan memiliki rating 0.
- Sorting "terlaris" memakai `sold_count`, "termurah" memakai harga terendah varian aktif, "terbaru" memakai `created_at`.
- Hasil katalog disimpan di Redis selama 60 detik per kombinasi filter dan sorting, dan cache dihapus ketika produk diubah.

### B. Halaman Produk dengan Beberapa Penjual, Harga Dibandingkan, Ulasan, Terjual, dan Garansi

1. **Cara Kerja**: Pembeli membuka `/produk/[slug]`. Halaman menampilkan tabel penjual yang menjual produk serupa beserta harga, rating toko, dan lencana verified. Pembeli memilih varian dan penjual, lalu menekan tombol beli. Di bawah halaman tampil ulasan terbit, jumlah terjual, dan keterangan garansi (jumlah hari). Tombol "Chat penjual" membuka percakapan sebelum membeli.
2. **Aturan Sistem**:

- Satu produk (`products`) dapat dijual beberapa penjual dengan cara setiap penjual membuat produk dengan nama dan kategori yang sama. Sistem menggabungkan halaman mereka melalui kolom `catalog_key` yang dibuat dari nama produk ternormalisasi dan kategori.
- Varian menyimpan harga sendiri. Harga yang ditampilkan adalah harga varian aktif dan harga flash sale bila sedang berlangsung.
- Garansi disimpan sebagai `warranty_days` (bilangan bulat 0 sampai 365). Nilai 0 berarti tanpa garansi dan tombol klaim tidak muncul.
- Ulasan hanya dari pesanan yang sudah `completed` atau `delivered`. Ulasan yang berstatus `HIDDEN` tidak dihitung dalam rating.

### C. Keranjang dan Checkout

1. **Cara Kerja**: Pembeli menambahkan varian ke keranjang. Keranjang disimpan di browser (localStorage). Di `/checkout` pembeli mengisi nama, email, nomor WhatsApp, dan opsional kode voucher. Saat tombol bayar ditekan, sistem membuat pesanan, mengunci stok, lalu membuka jendela pembayaran Midtrans.
2. **Aturan Sistem**:

- Keranjang maksimal 10 baris varian berbeda. Setiap baris memiliki jumlah (qty) minimal 1 dan maksimal sama dengan stok tersedia.
- Nama wajib, email wajib dengan format valid, nomor WhatsApp wajib dengan awalan 08 atau 628 dan 10 sampai 13 digit.
- Stok dikunci saat pesanan dibuat dengan status `RESERVED`. Stok dilepas kembali ke `AVAILABLE` jika pesanan berubah ke `expired` atau `failed`.
- Harga yang dipakai adalah harga saat checkout dibuat. Jika varian dinonaktifkan sebelum checkout, baris tersebut ditolak dan pembeli diminta memperbarui keranjang.
- Total akhir = subtotal dikurangi nilai voucher (tidak boleh lebih besar dari subtotal) dan tidak boleh kurang dari 1.

### D. Pembayaran Lewat QRIS, VA, E-Wallet, dan Kode Voucher

1. **Cara Kerja**: Pembeli memilih metode pembayaran yang tersedia di jendela Midtrans (QRIS, VA bank, atau e-wallet). Setelah pembayaran berhasil, Midtrans mengirim notifikasi ke sistem dan pesanan berubah menjadi `paid`. Kode voucher pembeli dipakai untuk mengurangi total sebelum pembayaran. Jika total akhir menjadi 0, pesanan langsung berstatus `paid` tanpa melalui Midtrans.
2. **Aturan Sistem**:

- Metode pembayaran yang aktif ditentukan oleh pengaturan di dashboard Midtrans. Aplikasi hanya mengirim total dan item.
- Kode voucher dibuat admin di tabel `vouchers` dengan field `code`, `value` (nominal rupiah), `min_order`, `expires_at`, dan `is_active`. Kode dibandingkan tanpa membedakan huruf besar dan kecil.
- Satu pesanan hanya memakai satu kode voucher.
- Notifikasi Midtrans wajib diverifikasi dengan signature (lihat Bab 8). Notifikasi yang sama dapat diterima berulang dan tidak boleh memproses pesanan dua kali.
- Status Midtrans `settlement` atau `capture` menjadi `paid`. Status `deny`, `cancel`, `failure` menjadi `failed`. Status `expire` menjadi `expired`. Status `pending` tetap `pending_payment`.

### E. Dana Ditahan (Escrow) dan Auto-Release 48 Jam

1. **Cara Kerja**: Setelah kode terkirim, dana penjual masuk ke saldo tertahan dan pesanan berstatus `delivered`. Pembeli dapat menekan "Pesanan diterima" di halaman pesanan. Jika pembeli tidak menekan tombol dan tidak ada klaim terbuka, dana otomatis cair ke saldo tersedia penjual setelah 48 jam dari waktu pengiriman.
2. **Aturan Sistem**:

- Lama tunggu auto-release disimpan di `.env` sebagai `ESCROW_AUTO_RELEASE_HOURS=48`.
- Saat status `delivered`, sistem menghitung `release_at = delivered_at + 48 jam` dan menjadwalkan job tertunda di BullMQ.
- Jika pembeli menekan "Pesanan diterima", job dibatalkan dan dana langsung cair.
- Jika status pesanan `disputed` pada saat job berjalan, pencairan ditunda dan job dijadwalkan ulang setelah sengketa selesai.
- Saldo tertahan (`balance_held`) dan saldo tersedia (`balance_available`) penjual dihitung dari tabel `ledger_entries`. Setiap perubahan saldo wajib tercatat sebagai satu baris ledger.

### F. Pengiriman Otomatis Akun, Kode, atau Token Setelah Bayar

1. **Cara Kerja**: Setelah pesanan `paid`, sistem mengambil satu stok per unit pesanan dari stok yang sudah dikunci, menandainya `SOLD`, lalu mengubah status pesanan menjadi `delivered`. Pembeli melihat kode di halaman `/pesanan/[invoice]` dan menerima tautan yang sama lewat email atau WhatsApp.
2. **Aturan Sistem**:

- Pengiriman dilakukan oleh job BullMQ `deliver-order` agar pengiriman tidak bergantung pada koneksi pembeli.
- Kode stok disimpan terenkripsi (AES-256-GCM dengan kunci dari `STOCK_ENCRYPTION_KEY`). Kode hanya didekripsi saat ditampilkan kepada pembeli yang memiliki tautan akses.
- Jika stok terkunci kurang dari jumlah unit pesanan (kasus langka), pesanan ditandai `failed`, dana tidak dibuat, dan pembayaran diproses refund otomatis melalui Midtrans.
- Tautan akses pesanan berupa token acak 32 byte. Yang disimpan di database hanya hash SHA-256 dari token.

### G. Cek Status Invoice Tanpa Login

1. **Cara Kerja**: Pembeli membuka `/cek-invoice`, memasukkan nomor invoice, dan menekan cek. Sistem menampilkan status pesanan dalam bahasa yang dipilih beserta tanggal perubahan terakhir. Kode atau akun tidak ditampilkan di halaman ini.
2. **Aturan Sistem**:

- Input nomor invoice harus sesuai format `LG-YYMMDD-XXXXXX`. Format yang salah ditolak sebelum dicari.
- Pencarian dibatasi 20 permintaan per menit per alamat IP untuk mencegah tebakan nomor invoice.
- Jika invoice tidak ditemukan, sistem menampilkan pesan "Invoice tidak ditemukan" tanpa petunjuk lain.

### H. Klaim Garansi dengan Unggah Bukti dan Respons Penjual

1. **Cara Kerja**: Pembeli membuka `/pesanan/[invoice]` dalam masa garansi, memilih item, mengisi alasan, dan mengunggah bukti (gambar atau tangkapan layar). Klaim masuk ke penjual dengan status `OPEN`. Penjual menjawab di `/penjual/klaim` atau menyetujui klaim. Jika pembeli tidak puas dengan jawaban penjual, pembeli dapat meminta mediasi admin. Admin memutuskan klaim.
2. **Aturan Sistem**:

- Klaim hanya dapat dibuka jika `warranty_days` lebih dari 0, status pesanan `delivered` atau `completed`, dan waktu sekarang masih di dalam `delivered_at + warranty_days`.
- Saat klaim dibuka, status pesanan menjadi `disputed` dan job auto-release dijeda. Status sebelum sengketa disimpan di kolom `previous_status` pada tabel `claims`.
- Bukti: format JPG, PNG, atau PDF dengan ukuran maksimal 5 MB per file, dan maksimal 3 file per klaim.
- Alasan klaim wajib diisi dengan minimal 20 karakter.
- Status klaim: `OPEN` (menunggu respons penjual), `RESPONDED` (penjual sudah membalas), `ESCALATED` (dimediasi admin), `RESOLVED_BUYER` (klaim diterima, pembeli dikembalikan dana), `RESOLVED_SELLER` (klaim ditolak).
- Penjual dapat menyetujui klaim sendiri, yang langsung menjadi `RESOLVED_BUYER`.
- Keputusan `RESOLVED_BUYER` memicu refund melalui Midtrans sebesar nilai item dan pencatatan `REFUND_DEDUCT` di ledger penjual. Jika keputusan `RESOLVED_SELLER`, status pesanan kembali ke `previous_status`.
- Jika semua item pada pesanan dikembalikan, status pesanan menjadi `refunded`.

### I. Chat Pembeli dan Penjual Sebelum Membeli

1. **Cara Kerja**: Dari halaman produk, pembeli menekan "Chat penjual". Pembeli mengisi nama dan email (sekali saja), lalu sistem membuat percakapan dan mengirim tautan `/chat/[token]` ke email pembeli. Penjual membalas dari `/penjual/chat`.
2. **Aturan Sistem**:

- Satu percakapan adalah satu pasangan produk, penjual, dan pembeli (email).
- Pesan maksimal 1000 karakter. Pesan kosong ditolak.
- Tautan chat menggunakan token acak yang hanya disimpan dalam bentuk hash.
- Chat tidak menampilkan data pribadi penjual selain nama toko.

### J. Flash Sale dengan Hitung Mundur, Diatur Penjual per Produk

1. **Cara Kerja**: Penjual membuka `/penjual/flash-sale`, memilih varian, mengisi harga flash sale, waktu mulai, dan waktu selesai. Selama periode aktif, harga flash sale tampil di produk dan beranda dengan hitung mundur. Setelah waktu selesai, harga kembali normal otomatis.
2. **Aturan Sistem**:

- Harga flash sale harus lebih kecil dari harga normal varian dan minimal 1 rupiah.
- Waktu selesai harus setelah waktu mulai. Satu varian hanya boleh memiliki satu flash sale aktif pada periode yang sama.
- Flash sale tidak mengubah stok. Stok tetap mengikuti varian.
- Admin dapat menonaktifkan flash sale dari `/admin/flash-sale` jika bermasalah.
- Hitung mundur dihitung dari waktu server agar tidak bergantung pada jam perangkat pembeli.

### K. Notifikasi Lewat Email atau WhatsApp

1. **Cara Kerja**: Sistem mengirim notifikasi otomatis pada kejadian berikut: pembayaran berhasil (ke pembeli), kode terkirim (ke pembeli), klaim dibuka atau direspons (ke pembeli dan penjual), dan penarikan dana diproses (ke penjual atau affiliator).
2. **Aturan Sistem**:

- Email dikirim melalui SMTP (lihat variabel `SMTP_*`).
- WhatsApp dikirim melalui penyedia API yang dipilih user (lihat variabel `WA_*`). Jika pembeli tidak mengisi nomor WhatsApp, notifikasi hanya lewat email.
- Pengiriman dilakukan lewat antrean BullMQ dengan percobaan ulang maksimal 3 kali.
- Setiap pengiriman dicatat di tabel `notification_logs` dengan status `SENT` atau `FAILED`.
- Isi notifikasi tidak menyertakan kode stok. Kode hanya tampil lewat tautan akses pesanan.

### L. Mode Gelap, Mode Terang, dan Multi Bahasa (ID dan EN)

1. **Cara Kerja**: Pengunjung memilih mode tampilan dan bahasa dari header. Pilihan tersimpan di browser dan dipakai pada kunjungan berikutnya.
2. **Aturan Sistem**:

- Bahasa default Indonesia (`id`). Pilihan kedua Inggris (`en`). Bahasa ditulis di URL sebagai awalan, contoh `/en/katalog`.
- Mode tampilan default mengikuti pengaturan perangkat.
- Seluruh teks UI, pesan error, dan label status tersedia dalam dua bahasa. Data yang diisi penjual (nama produk, deskripsi) tampil apa adanya.
- Format angka dan tanggal mengikuti bahasa yang dipilih.

### M. Pendaftaran dan Verifikasi Toko dengan KTP atau Rekening

1. **Cara Kerja**: Calon penjual mendaftar di `/daftar/penjual` dengan email, kata sandi, nama toko, dan nama pemilik. Setelah masuk, penjual membuka `/penjual/verifikasi`, memilih metode verifikasi (KTP atau rekening), lalu mengunggah dokumen atau mengisi data rekening. Admin menyetujui atau menolak di `/admin/penjual`. Penjual yang lolos menerima lencana "verified".
2. **Aturan Sistem**:

- Penjual wajib memilih satu metode verifikasi: KTP (unggah foto KTP, format JPG atau PNG, maksimal 5 MB) atau rekening (nama bank, nomor rekening, dan nama pemilik rekening).
- Data rekening tetap wajib diisi sebelum penarikan dana pertama, walaupun verifikasi memakai KTP.
- Nama pemilik rekening wajib sama dengan nama pemilik toko yang didaftarkan.
- Nomor KTP disimpan dalam bentuk tersamar (hanya 4 digit terakhir yang tampil). Foto KTP hanya dapat dilihat oleh admin.
- Status penjual: `PENDING` (menunggu verifikasi), `VERIFIED` (lolos, lencana aktif), `REJECTED` (ditolak dengan catatan), `BLOCKED` (diblokir admin). Penjual `PENDING`, `REJECTED`, atau `BLOCKED` tidak dapat menayangkan produk.
- Penjual yang diblokir: produk disembunyikan otomatis, pesanan baru tidak dapat dibuat, dan saldo tetap tercatat untuk diproses sesuai keputusan admin.

### N. Manajemen Produk: Tambah Varian, Harga, Stok, dan Deskripsi

1. **Cara Kerja**: Penjual membuka `/penjual/produk/baru`, mengisi nama produk, kategori, deskripsi, jumlah hari garansi, dan persentase komisi affiliate (10 sampai 20 persen). Setelah disimpan, penjual menambah varian (nama varian, harga, status aktif) di `/penjual/produk/[id]`. Produk berstatus `DRAFT` sampai penjual menekan "Tayangkan".
2. **Aturan Sistem**:

- Nama produk wajib 5 sampai 120 karakter. Deskripsi wajib minimal 50 karakter.
- Harga varian wajib bilangan bulat lebih dari 0 dan maksimal 10.000.000 rupiah.
- Garansi: bilangan bulat 0 sampai 365 hari.
- Komisi affiliate: 10 sampai 20 persen. Nilai di luar rentang ditolak.
- Satu produk minimal memiliki satu varian aktif sebelum dapat ditayangkan.
- Status produk: `DRAFT`, `ACTIVE`, `HIDDEN` (disembunyikan penjual atau admin), `REJECTED` (ditolak admin).
- Produk yang diubah oleh penjual setelah ada pesanan tidak mengubah harga pesanan yang sudah dibuat.

### O. Stok Otomatis: Unggah Daftar Akun atau Kode, Dikirim Satu per Pembeli

1. **Cara Kerja**: Penjual membuka `/penjual/produk/[id]/stok`, memilih varian, lalu mengunggah berkas teks (`.txt`) berisi daftar akun atau kode. Format: satu kode per baris. Sistem membaca setiap baris, membuang baris kosong, membuang duplikat, lalu menyimpan sebagai stok `AVAILABLE`. Setiap pesanan menerima satu kode.
2. **Aturan Sistem**:

- Berkas wajib berformat teks biasa `.txt` dengan ukuran maksimal 5 MB.
- Setiap baris menjadi satu item stok. Spasi di awal dan akhir baris dibuang.
- Duplikat dicek per varian menggunakan hash kode (`code_hash`). Baris duplikat dilewati dan dihitung dalam ringkasan unggahan.
- Hasil unggahan menampilkan jumlah baris diterima, disimpan, dilewati (duplikat atau kosong), dan total stok tersedia.
- Stok yang sudah terjual tidak dapat diubah atau dihapus oleh penjual.
- Stok `AVAILABLE` dapat dihapus penjual sebelum dikunci oleh pesanan.

### P. Dashboard Penjualan: Pesanan, Omzet, Saldo Tertahan, dan Saldo Bisa Ditarik

1. **Cara Kerja**: Penjual membuka `/penjual` untuk melihat ringkasan: jumlah pesanan hari ini dan bulan ini, omzet (total penjualan bersih sebelum komisi), saldo tertahan, dan saldo tersedia. Daftar pesanan terbaru tampil di `/penjual/pesanan` dengan status masing-masing.
2. **Aturan Sistem**:

- Omzet dihitung dari pesanan berstatus `delivered`, `completed`, dan `disputed` (tidak termasuk `refunded`).
- Saldo tertahan adalah total pendapatan bersih (setelah komisi platform dan komisi affiliate) dari pesanan berstatus `delivered` atau `disputed`.
- Saldo tersedia adalah total pendapatan bersih dari pesanan berstatus `completed` dikurangi penarikan yang sudah diajukan.
- Rincian potongan (komisi platform dan komisi affiliate) tampil per pesanan.

### Q. Penarikan Dana ke Bank atau E-Wallet

1. **Cara Kerja**: Penjual atau affiliator membuka halaman penarikan, memasukkan jumlah, memilih tujuan (bank atau e-wallet), dan mengisi nomor rekening atau nomor e-wallet beserta nama pemilik. Permintaan berstatus `REQUESTED`. Admin membuka `/admin/keuangan`, mentransfer dana secara manual, lalu menandai permintaan sebagai `PAID` atau `REJECTED` (dengan alasan).
2. **Aturan Sistem**:

- Jumlah penarikan minimal 50.000 rupiah (nilai di `.env` sebagai `WITHDRAW_MIN_AMOUNT`) dan maksimal sama dengan saldo tersedia.
- Saat permintaan dibuat, jumlah dipindah dari saldo tersedia ke status tertahan penarikan (`WITHDRAW_REQUEST`) agar tidak dapat diajukan dua kali.
- Jika permintaan `REJECTED`, jumlah dikembalikan ke saldo tersedia dengan `WITHDRAW_REJECTED`.
- Jika `PAID`, pencatatan akhir `WITHDRAW_PAID` dibuat dan penjual menerima notifikasi.
- Nama pemilik rekening wajib sama dengan nama pada verifikasi toko (untuk penjual) atau nama pada profil affiliator.

### R. Iklan atau Sponsor agar Toko Tampil di Toko Unggulan

1. **Cara Kerja**: Penjual membuka `/penjual/iklan`, memilih periode tayang (tanggal mulai dan selesai), lalu mengajukan. Admin menyetujui di `/admin/sponsor`. Toko yang sedang aktif tampil di bagian "Toko Unggulan" pada beranda dengan label "Sponsor".
2. **Aturan Sistem**:

- Periode tayang minimal 1 hari dan maksimal 30 hari per pengajuan.
- Satu toko hanya boleh memiliki satu periode aktif pada waktu yang sama.
- Hanya toko berstatus `VERIFIED` yang dapat mengajukan.
- Status sponsor: `REQUESTED`, `ACTIVE`, `ENDED`, `REJECTED`.
- Pembayaran iklan dicatat admin secara manual. Sistem tidak memproses pembayaran iklan dalam versi awal.

### S. Integrasi Supplier PPOB Digiflazz (Pulsa, Paket Data, Token PLN, Top-up Game)

1. **Cara Kerja**: Sistem menarik daftar harga (price list) dari Digiflazz secara berkala dan menyimpannya di tabel `topup_products`. Pembeli memilih kategori di `/topup`, memilih produk di `/topup/[kategori]`, mengisi nomor tujuan atau ID game di `/topup/[kategori]/[sku]`, lalu membayar lewat Midtrans.
2. **Aturan Sistem**:

- Kategori top-up: Pulsa, Paket Data, Token PLN, Top Up Game.
- Hanya produk dengan `is_active = true` (sesuai status dari Digiflazz) yang tampil.
- Harga jual sama dengan harga dari price list Digiflazz ditambah margin tetap dari `.env` (`TOPUP_MARGIN_RUPIAH`, nilai awal 0). Margin ini belum ditetapkan user dan perlu konfirmasi sebelum produksi.
- Sinkronisasi price list dijalankan oleh job terjadwal setiap 30 menit (nilai di `.env` sebagai `DIGIFLAZZ_PRICELIST_MINUTES`).

### T. Input ID Game atau Nomor, Bayar, dan Diproses Otomatis (Termasuk Refund Otomatis)

1. **Cara Kerja**: Pembeli mengisi nomor tujuan atau ID game dan menekan bayar. Setelah Midtrans mengonfirmasi pembayaran, sistem mengirim transaksi ke Digiflazz dengan referensi sama dengan nomor invoice. Jika Digiflazz menjawab `Sukses`, pesanan menjadi `completed`. Jika `Gagal`, sistem langsung mengajukan refund otomatis melalui Midtrans, dan pesanan menjadi `refunded`. Jika `Pending`, sistem menunggu status akhir lewat webhook Digiflazz atau pengecekan ulang otomatis.
2. **Aturan Sistem**:

- Nomor tujuan wajib diisi. Format mengikuti aturan SKU (hanya angka untuk pulsa, paket data, dan token PLN; ID game sesuai format game). Validasi format sederhana dilakukan sebelum pembayaran.
- Pesanan top-up tidak memiliki escrow. Dana langsung dianggap selesai setelah status `completed`.
- Refund otomatis berlaku untuk status `Gagal` dan untuk pengecekan ulang yang tetap gagal setelah `DIGIFLAZZ_RECHECK_MAX` kali (nilai di `.env`).
- Tiap pengiriman ke Digiflazz memakai `ref_id` yang sama dengan nomor invoice, sehingga pengiriman ulang tidak membuat transaksi ganda.
- Nomor seri (SN) dari Digiflazz disimpan di `topup_orders.supplier_sn` dan ditampilkan di halaman pesanan.

### U. Link Referral dengan Cookie 7 Hari, Komisi 10 sampai 20 Persen, dan Saldo Affiliate

1. **Cara Kerja**: Affiliator mendaftar di `/daftar/affiliate` dan mendapat kode referral unik. Link referral berbentuk `/produk/[slug]?ref=KODE`. Saat pengunjung membuka link, sistem menyimpan cookie `ref` selama 7 hari. Jika pengunjung membeli produk dalam masa cookie, pesanan dicatat atas nama affiliator. Komisi masuk ke saldo tertahan affiliator dan cair menjadi saldo tersedia ketika pesanan selesai (`completed`).
2. **Aturan Sistem**:

- Lama cookie: 7 hari (`AFFILIATE_COOKIE_DAYS=7`).
- Komisi = harga item x persentase komisi produk (10 sampai 20 persen, diatur penjual). Komisi affiliate diambil dari bagian penjual, bukan menambah harga pembeli.
- Jika ada cookie referral lain yang lebih baru, cookie baru menggantikan cookie lama.
- Pesanan yang di-refund tidak menghasilkan komisi. Komisi yang sudah tercatat dikurangi dengan `REFUND_DEDUCT`.
- Penarikan saldo affiliate mengikuti aturan Bagian Q.

### V. Leaderboard Penjual dan Affiliator Terbaik Mingguan

1. **Cara Kerja**: Halaman `/leaderboard` menampilkan 10 penjual dan 10 affiliator teratas minggu berjalan, diurutkan dari nilai penjualan atau komisi tertinggi. Peringkat direset setiap Senin pukul 00.00 WIB.
2. **Aturan Sistem**:

- Skor penjual = total nilai pesanan `completed` minggu berjalan. Skor affiliator = total komisi pesanan `completed` minggu berjalan.
- Skor disimpan di Redis sorted set dengan nama kunci per minggu, contoh `lb:seller:2026W25` dan `lb:affiliate:2026W25`.
- Pesanan yang di-refund dikurangi dari skor.
- Toko diblokir atau affiliator nonaktif tidak tampil di leaderboard.
- Nilai 10 peringkat ditetapkan sebagai batas tampilan awal.

### W. Blog dan SEO untuk Menarik Trafik dari Google

1. **Cara Kerja**: Admin menulis artikel di `/admin/blog` (judul, ringkasan, isi, meta deskripsi, gambar sampul) lalu menerbitkannya. Artikel tampil di `/blog` dan `/blog/[slug]` dengan metadata SEO lengkap.
2. **Aturan Sistem**:

- Judul 10 sampai 120 karakter. Meta deskripsi 50 sampai 160 karakter. Slug dibuat otomatis dari judul dan dapat diubah admin sebelum terbit.
- Isi artikel memakai Markdown yang dirender dengan aman (tanpa HTML mentah).
- Hanya artikel berstatus `PUBLISHED` yang tampil publik dan masuk sitemap.
- Detail teknis SEO ada di Bab 8.

### X. Admin: Verifikasi dan Blokir Penjual, Mediasi Sengketa, Komisi per Kategori, Moderasi Produk dan Ulasan

1. **Cara Kerja**:

- Verifikasi dan blokir: admin membuka `/admin/penjual`, memeriksa dokumen, lalu menyetujui, menolak (dengan catatan), atau memblokir penjual.
- Mediasi sengketa: admin membuka `/admin/sengketa`, membaca bukti dan balasan kedua pihak, lalu memutuskan `RESOLVED_BUYER` atau `RESOLVED_SELLER`.
- Komisi per kategori: admin membuka `/admin/komisi`, mengubah persentase komisi platform per kategori.
- Moderasi: admin membuka `/admin/moderasi`, mengubah status produk (`ACTIVE`, `HIDDEN`, `REJECTED`) dan status ulasan (`PUBLISHED`, `HIDDEN`).

2. **Aturan Sistem**:

- Komisi platform per kategori: 0 sampai 30 persen. Perubahan hanya berlaku untuk pesanan baru.
- Nilai komisi awal setiap kategori di database: 5.00 persen (nilai contoh, dapat diubah admin).
- Keputusan admin wajib memiliki catatan minimal 10 karakter.
- Blokir penjual otomatis menyembunyikan seluruh produk penjual tersebut.

### Y. Admin: Laporan Keuangan, Kelola Banner, Flash Sale, dan Toko Sponsor

1. **Cara Kerja**:

- Laporan keuangan: admin membuka `/admin/keuangan`, memilih rentang tanggal, lalu melihat total transaksi (`paid` sampai `completed`), total komisi platform, total komisi affiliate, total penarikan (`PAID`), dan total refund (`refunded`).
- Banner: admin membuka `/admin/banner`, menambah banner (judul, gambar, tautan, urutan, periode tayang), atau menonaktifkan banner.
- Flash sale: admin membuka `/admin/flash-sale` dan dapat menonaktifkan flash sale tertentu.
- Toko sponsor: admin membuka `/admin/sponsor`, menyetujui atau menolak pengajuan, dan menetapkan periode aktif.
- Kode voucher: admin membuka `/admin/voucher`, membuat kode (kode unik, nilai rupiah, minimal belanja, tanggal kedaluwarsa), atau menonaktifkan kode.

2. **Aturan Sistem**:

- Laporan hanya membaca data dari tabel `orders`, `ledger_entries`, `withdrawals`, dan `refunds`. Tidak ada data yang diubah dari laporan.
- Gambar banner maksimal 2 MB dengan format JPG, PNG, atau WEBP. Judul banner wajib diisi.
- Nilai voucher harus lebih kecil dari minimal belanja.
- Kode voucher unik secara global (tanpa membedakan huruf besar dan kecil).

---

## 7. Alur Navigasi & Arsitektur Layout

_Peta navigasi alur halaman dan struktur tata letak (layout)._

### Arsitektur Layout (Persisten)

- **Layout Publik**: Header berisi logo LootGim, menu Katalog, Top-up, Leaderboard, Blog, Cek Invoice, tombol Masuk, tombol keranjang dengan jumlah item, pilihan bahasa (ID atau EN), dan tombol mode gelap atau terang. Footer berisi tautan ke Cek Invoice, Blog, dan Masuk, serta hak cipta. Halaman Keranjang dan Checkout memakai layout publik yang sama tanpa banner.
- **Layout Dashboard Penjual**: Sidebar kiri berisi Dashboard, Produk, Pesanan, Klaim, Chat, Flash Sale, Iklan, Penarikan, dan Verifikasi. Header atas berisi nama toko, lencana verified, dan tombol keluar. Pada layar kecil, sidebar berubah menjadi menu atas yang dapat dibuka.
- **Layout Affiliator**: Sidebar sederhana berisi Dashboard Affiliator dan Penarikan. Header atas berisi nama affiliator dan tombol keluar.
- **Layout Admin**: Sidebar kiri berisi Dashboard, Penjual, Sengketa, Komisi, Moderasi, Keuangan, Banner, Flash Sale, Sponsor, Voucher, dan Blog. Header atas berisi nama admin dan tombol keluar.

### Bagan Alur (Flowchart)

```mermaid
flowchart TD
    A[Pengunjung] --> B[Beranda atau Katalog]
    B --> C[Halaman Produk]
    C --> D[Chat Penjual opsional]
    C --> E[Keranjang]
    E --> F[Checkout]
    F --> G[Pembayaran Midtrans]
    G --> H{Pembayaran berhasil}
    H -->|Tidak| I[Expired atau Failed]
    H -->|Ya| J[Kode dikirim otomatis]
    J --> K[Pesanan diterima atau 48 jam]
    K --> L[Dana cair ke saldo tersedia]
    J --> M[Klaim garansi dalam masa garansi]
    M --> N[Respons penjual]
    N --> O{Disetujui}
    O -->|Ya| P[Refund ke pembeli]
    O -->|Tidak| Q[Mediasi admin]
    Q --> P
    Q --> R[Penjual menang]
    B --> S[Top-up Digiflazz]
    S --> G
    S --> T{Digiflazz Sukses}
    T -->|Ya| U[Pesanan completed]
    T -->|Tidak| V[Refund otomatis]
```

---

## 8. Kebutuhan Non-Fungsional (SEO, Keamanan, & Performa)

_Syarat wajib agar website siap rilis ke publik (production-ready)._

- **SEO**:
  - Setiap halaman publik (`/`, `/katalog`, `/katalog/[kategori]`, `/produk/[slug]`, `/toko/[slug]`, `/topup`, `/topup/[kategori]`, `/leaderboard`, `/blog`, `/blog/[slug]`, `/cek-invoice`) memiliki title dan meta description unik. Title maksimal 60 karakter dan meta description 50 sampai 160 karakter.
  - Halaman produk dan artikel blog memiliki Open Graph (`og:title`, `og:description`, `og:image`, `og:url`).
  - Halaman produk memakai data terstruktur JSON-LD tipe Product dengan harga dan rating dari data asli.
  - `sitemap.xml` berisi halaman publik dan produk ACTIVE. `robots.txt` memblokir seluruh area `/penjual`, `/affiliate`, `/admin`, `/pesanan`, `/chat`, dan `/checkout`.
  - Halaman dengan tautan akses (`/pesanan`, `/chat`, `/pembayaran`) diberi meta `noindex`.
  - URL memakai slug yang dibuat dari nama dan tetap tidak berubah setelah dipublikasikan.
- **Keamanan**:
  - Validasi input di sisi server dengan class-validator pada setiap endpoint NestJS. Validasi di frontend hanya untuk pengalaman pengguna.
  - Kata sandi di-hash dengan bcrypt (cost minimal 12). Login memakai JWT yang disimpan di cookie httpOnly, secure, dan SameSite=Lax.
  - Rate limit: login maksimal 5 percobaan per 15 menit per alamat IP. Cek invoice 20 permintaan per menit per IP. Endpoint pembuatan pesanan 10 permintaan per menit per IP.
  - Webhook Midtrans wajib diverifikasi dengan signature SHA-512 (`order_id`, `status_code`, `gross_amount`, dan `server key`). Webhook Digiflazz wajib diverifikasi dengan header signature sesuai dokumentasi Digiflazz.
  - Kode stok dan data KTP dienkripsi saat disimpan. Nomor KTP ditampilkan tersamar.
  - Tautan akses pesanan dan chat memakai token acak 32 byte, hanya disimpan dalam bentuk hash.
  - Seluruh input teks di-escape saat ditampilkan. Markdown blog dirender tanpa HTML mentah.
  - Header keamanan dasar (helmet) dan CORS hanya mengizinkan domain frontend.
  - Unggahan file dibatasi jenis dan ukuran (lihat Bagian O, H, dan M). Nama file diganti dengan nama acak saat disimpan.
  - Kata sandi default tidak boleh dipakai di produksi. Admin pertama dibuat melalui seed dengan kata sandi dari `.env`.
- **Performa**:
  - Gambar produk dan banner memakai komponen gambar Next.js dengan format WEBP dan ukuran responsif.
  - Komponen berat (editor blog, grafik laporan keuangan) dimuat dengan lazy loading.
  - Cache Redis untuk katalog (60 detik), daftar kategori (5 menit), dan price list Digiflazz (sesuai jadwal sinkronisasi).
  - Halaman publik menggunakan rendering statis dengan revalidasi (ISR) per 60 detik. Halaman dashboard dirender dinamis.
  - Target waktu respons API untuk katalog dan produk di bawah 300 milidetik pada kondisi cache aktif.

---

## 9. Panduan Bahasa, Copywriting, & Data Dummy

_Panduan nada bicara (Tone of Voice) dan contoh data agar prototipe terasa nyata._

- **Gaya Bahasa**: Profesional, ramah, dan membumi. Gunakan "Anda" untuk pembeli dan penjual, dan "kami" untuk platform. Kalimat pendek dan kata kerja konkret. Contoh tombol: "Bayar sekarang", "Pesanan diterima", "Ajukan klaim", "Tarik saldo". Contoh pesan error: "Nomor WhatsApp harus diawali 08 atau 628." Hindari kata pengisi dan em-dash di seluruh UI.
- **Instruksi Data Dummy**: JANGAN PERNAH MENGGUNAKAN "Lorem Ipsum". Selalu gunakan data dummy berbahasa Indonesia yang relevan dengan konteks aplikasi. Berikut contoh spesifik untuk entitas utama:
  - Penjual: "Gudang Akun Nusantara" (Jakarta, terverifikasi), "Kios Voucher Dimas" (Bandung, terverifikasi), "Top Up Cepat Sinta" (Medan, pending verifikasi).
  - Produk: "Langganan AI Premium 1 Bulan" (AI & Tools, Rp 85.000), "Voucher Game 180 Diamond" (Game, Rp 42.000), "Lisensi Office 2021 Original" (Software, Rp 150.000), "Akun Streaming Musik 3 Bulan" (Lainnya, Rp 58.000).
  - Varian: "Paket Harian" dan "Paket Bulanan" untuk produk langganan.
  - Kode stok contoh: `GN-7K2P-9QWX-LM4T` (format acak, bukan kode nyata).
  - Pembeli: "Rizky Pratama" (rizky.pratama@contoh.id, 0812-3456-7890), "Aulia Ramadhani" (aulia.r@contoh.id, 0857-1122-3344).
  - Affiliator: "Kreator Kopi Digital" (kode referral `KOPIDIG7`), "Admin Grup Gamers Bekasi" (kode `GAMBEK21`).
  - Nomor invoice contoh: `LG-260615-A7K9Q2`, `LG-260616-M3TX8P`.
  - Top-up contoh: "Pulsa Telkomsel 50.000" (Rp 51.500), "Token PLN 100.000" (Rp 101.000), "Mobile Legends 86 Diamond" (ID tujuan 123456789 (2034)). Harga contoh menggunakan margin 0, nilai final mengikuti price list Digiflazz.
  - Ulasan contoh: "Kode langsung masuk dua menit setelah bayar, penjual juga cepat balas chat." (Rating 5, Rizky P.)
  - Artikel blog contoh: "Cara Mengecek Keaslian Lisensi Software Sebelum Membeli" dan "Panduan Top-up Game Tanpa Salah ID".

---

## 10. Fondasi Teknis (Untuk Tim Pengembang / Programmer & AI)

_Petunjuk arsitektur teknis spesifik._

- **Bahasa & Framework**:
  - Frontend: Next.js 15 (App Router) dengan TypeScript, React 19, Tailwind CSS 4, next-intl (ID dan EN), next-themes (mode gelap dan terang), TanStack Query untuk pengambilan data, React Hook Form dengan Zod untuk form.
  - Backend: NestJS 10 (REST API) dengan TypeScript di Node.js 20 LTS. Modul utama: auth, catalog, product, stock, cart, checkout, payment (Midtrans), escrow, delivery, claim, chat, flashsale, notification, seller, affiliate, withdrawal, sponsor, banner, review, blog, leaderboard, topup (Digiflazz), admin, dan report.
  - Antrean dan cache: BullMQ di atas Redis 7 untuk job pengiriman, auto-release, notifikasi, sinkronisasi price list, dan pengecekan ulang Digiflazz.
  - Pembayaran: Midtrans (Snap untuk QRIS, VA, dan e-wallet; Refund API untuk refund; Notifikasi HTTP untuk webhook).
  - Supplier PPOB: Digiflazz (price list, transaksi, webhook).
- **Tampilan Antarmuka (UI)**: Tailwind CSS dengan token warna dari Bab 4. Komponen dasar ditulis sendiri (Button, Input, Badge, Card, Modal, Countdown, Toast, Skeleton, EmptyState). Ikon memakai Lucide React.
- **Autentikasi**: Login email dan kata sandi hanya untuk penjual, affiliator, dan admin. Token JWT (access token 1 jam, refresh token 14 hari) disimpan di cookie httpOnly. Peran (role): `SELLER`, `AFFILIATE`, `ADMIN`. Guard NestJS memeriksa peran di setiap endpoint. Pembeli tidak memiliki akun dan memakai tautan akses atau nomor invoice.
- **Database**: MySQL 8 dengan Prisma ORM (`schema.prisma`). Semua nilai uang disimpan sebagai `Int` rupiah. Persentase disimpan sebagai `Decimal(5,2)`. Waktu disimpan dalam UTC.

### Struktur Skema Database Nyata

_(Skema Prisma untuk MySQL. Tabel utama: users, sellers, affiliates, categories, products, product_variants, stock_items, flash_sales, vouchers, orders, order_items, topup_orders, topup_products, payments, refunds, ledger_entries, withdrawals, claims, claim_messages, reviews, chat_threads, chat_messages, banners, sponsor_slots, blog_posts, notification_logs.)_

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

enum Role {
  SELLER
  AFFILIATE
  ADMIN
}

enum SellerStatus {
  PENDING
  VERIFIED
  REJECTED
  BLOCKED
}

enum VerifyMethod {
  KTP
  REKENING
}

enum CategoryType {
  MARKETPLACE
  TOPUP
}

enum ProductStatus {
  DRAFT
  ACTIVE
  HIDDEN
  REJECTED
}

enum StockStatus {
  AVAILABLE
  RESERVED
  SOLD
}

enum OrderType {
  MARKETPLACE
  TOPUP
}

enum OrderStatus {
  PENDING_PAYMENT
  PAID
  DELIVERED
  COMPLETED
  DISPUTED
  REFUNDED
  FAILED
  EXPIRED
}

enum EscrowStatus {
  NONE
  HELD
  RELEASED
  REFUNDED
}

enum ClaimStatus {
  OPEN
  RESPONDED
  ESCALATED
  RESOLVED_BUYER
  RESOLVED_SELLER
}

enum LedgerType {
  HOLD
  RELEASE
  WITHDRAW_REQUEST
  WITHDRAW_PAID
  WITHDRAW_REJECTED
  REFUND_DEDUCT
}

enum WithdrawStatus {
  REQUESTED
  PAID
  REJECTED
}

enum SponsorStatus {
  REQUESTED
  ACTIVE
  ENDED
  REJECTED
}

enum ReviewStatus {
  PUBLISHED
  HIDDEN
}

enum BlogStatus {
  DRAFT
  PUBLISHED
}

enum TopupSupplierStatus {
  PENDING
  SUKSES
  GAGAL
}

model User {
  id           Int      @id @default(autoincrement())
  email        String   @unique @db.VarChar(160)
  passwordHash String   @db.VarChar(100)
  name         String   @db.VarChar(120)
  role         Role
  locale       String   @default("id") @db.VarChar(5)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  seller       Seller?
  affiliate    Affiliate?
}

model Seller {
  id                 Int          @id @default(autoincrement())
  userId             Int          @unique
  storeName          String       @db.VarChar(120)
  slug               String       @unique @db.VarChar(140)
  status             SellerStatus @default(PENDING)
  verifiedBadge      Boolean      @default(false)
  verifyMethod       VerifyMethod?
  idNumberMasked     String?      @db.VarChar(20)
  idImageUrl         String?      @db.VarChar(255)
  bankName           String?      @db.VarChar(60)
  bankAccountNumber  String?      @db.VarChar(40)
  bankAccountName    String?      @db.VarChar(120)
  balanceHeld        Int          @default(0)
  balanceAvailable   Int          @default(0)
  rejectNote         String?      @db.VarChar(255)
  createdAt          DateTime     @default(now())
  user               User         @relation(fields: [userId], references: [id])
  products           Product[]
  @@index([status])
}

model Affiliate {
  id               Int      @id @default(autoincrement())
  userId           Int      @unique
  referralCode     String   @unique @db.VarChar(20)
  balanceHeld      Int      @default(0)
  balanceAvailable Int      @default(0)
  createdAt        DateTime @default(now())
  user             User     @relation(fields: [userId], references: [id])
}

model Category {
  id                       Int          @id @default(autoincrement())
  name                     String       @db.VarChar(80)
  slug                     String       @unique @db.VarChar(90)
  type                     CategoryType @default(MARKETPLACE)
  platformCommissionPercent Decimal     @default(5.00) @db.Decimal(5, 2)
  products                 Product[]
}

model Product {
  id                       Int           @id @default(autoincrement())
  sellerId                 Int
  categoryId               Int
  name                     String        @db.VarChar(120)
  slug                     String        @unique @db.VarChar(140)
  catalogKey               String        @db.VarChar(160)
  description              String        @db.Text
  warrantyDays             Int           @default(0)
  affiliateCommissionPercent Decimal     @default(10.00) @db.Decimal(5, 2)
  status                   ProductStatus @default(DRAFT)
  ratingAvg                Decimal       @default(0.00) @db.Decimal(3, 2)
  reviewCount              Int           @default(0)
  soldCount                Int           @default(0)
  createdAt                DateTime      @default(now())
  updatedAt                DateTime      @updatedAt
  seller                   Seller        @relation(fields: [sellerId], references: [id])
  category                 Category      @relation(fields: [categoryId], references: [id])
  variants                 ProductVariant[]
  reviews                  Review[]
  chatThreads              ChatThread[]
  @@index([catalogKey])
  @@index([status, categoryId])
}

model ProductVariant {
  id        Int      @id @default(autoincrement())
  productId Int
  name      String   @db.VarChar(120)
  price     Int
  isActive  Boolean  @default(true)
  product   Product  @relation(fields: [productId], references: [id])
  stock     StockItem[]
  flashSales FlashSale[]
}

model StockItem {
  id          Int         @id @default(autoincrement())
  variantId   Int
  codeEncrypted String    @db.Text
  codeHash    String      @db.VarChar(64)
  status      StockStatus @default(AVAILABLE)
  orderItemId Int?
  uploadedAt  DateTime    @default(now())
  soldAt      DateTime?
  variant     ProductVariant @relation(fields: [variantId], references: [id])
  @@unique([variantId, codeHash])
  @@index([variantId, status])
}

model FlashSale {
  id        Int      @id @default(autoincrement())
  variantId Int
  salePrice Int
  startsAt  DateTime
  endsAt    DateTime
  isActive  Boolean  @default(true)
  variant   ProductVariant @relation(fields: [variantId], references: [id])
  @@index([startsAt, endsAt])
}

model Voucher {
  id        Int       @id @default(autoincrement())
  code      String    @unique @db.VarChar(40)
  value     Int
  minOrder  Int       @default(0)
  expiresAt DateTime?
  isActive  Boolean   @default(true)
  orders    Order[]
}

model Order {
  id              Int         @id @default(autoincrement())
  invoiceNo       String      @unique @db.VarChar(20)
  orderType       OrderType   @default(MARKETPLACE)
  buyerName       String      @db.VarChar(120)
  buyerEmail      String      @db.VarChar(160)
  buyerPhone      String      @db.VarChar(15)
  subtotal        Int
  voucherId       Int?
  discount        Int         @default(0)
  total           Int
  status          OrderStatus @default(PENDING_PAYMENT)
  previousStatus  OrderStatus?
  affiliateId     Int?
  accessTokenHash String      @db.VarChar(64)
  deliveredAt     DateTime?
  releaseAt       DateTime?
  completedAt     DateTime?
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
  voucher         Voucher?    @relation(fields: [voucherId], references: [id])
  items           OrderItem[]
  payments        Payment[]
  topup           TopupOrder?
  refunds         Refund[]
  @@index([status, releaseAt])
}

model OrderItem {
  id            Int          @id @default(autoincrement())
  orderId       Int
  productId     Int
  variantId     Int
  sellerId      Int
  qty           Int          @default(1)
  unitPrice     Int
  lineTotal     Int
  platformFee   Int          @default(0)
  affiliateFee  Int          @default(0)
  sellerEarning Int          @default(0)
  escrowStatus  EscrowStatus @default(NONE)
  warrantyUntil DateTime?
  order         Order        @relation(fields: [orderId], references: [id])
  claims        Claim[]
  @@index([sellerId])
}

model TopupOrder {
  id            Int                  @id @default(autoincrement())
  orderId       Int                  @unique
  buyerSkuCode  String               @db.VarChar(60)
  customerNo    String               @db.VarChar(40)
  refId         String               @unique @db.VarChar(20)
  supplierStatus TopupSupplierStatus @default(PENDING)
  supplierSn    String?              @db.VarChar(120)
  price         Int
  recheckCount  Int                  @default(0)
  createdAt     DateTime             @default(now())
  updatedAt     DateTime             @updatedAt
  order         Order                @relation(fields: [orderId], references: [id])
}

model TopupProduct {
  id           Int      @id @default(autoincrement())
  buyerSkuCode String   @unique @db.VarChar(60)
  productName  String   @db.VarChar(160)
  brand        String   @db.VarChar(80)
  category     String   @db.VarChar(80)
  price        Int
  isActive     Boolean  @default(true)
  syncedAt     DateTime @default(now())
}

model Payment {
  id                Int      @id @default(autoincrement())
  orderId           Int
  midtransOrderId   String   @unique @db.VarChar(20)
  transactionId     String?  @db.VarChar(80)
  paymentType       String?  @db.VarChar(40)
  transactionStatus String   @db.VarChar(30)
  grossAmount       Int
  snapToken         String?  @db.VarChar(120)
  rawPayload        Json?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  order             Order    @relation(fields: [orderId], references: [id])
}

model Refund {
  id        Int      @id @default(autoincrement())
  orderId   Int
  amount    Int
  reason    String   @db.VarChar(255)
  status    String   @db.VarChar(20)
  createdAt DateTime @default(now())
  order     Order    @relation(fields: [orderId], references: [id])
}

model LedgerEntry {
  id          Int        @id @default(autoincrement())
  sellerId    Int?
  affiliateId Int?
  orderItemId Int?
  type        LedgerType
  amount      Int
  note        String?    @db.VarChar(255)
  createdAt   DateTime   @default(now())
  @@index([sellerId, type])
  @@index([affiliateId, type])
}

model Withdrawal {
  id            Int            @id @default(autoincrement())
  actorType     Role
  sellerId      Int?
  affiliateId   Int?
  amount        Int
  method        String         @db.VarChar(10)
  destinationName String       @db.VarChar(60)
  accountNumber String         @db.VarChar(40)
  accountName   String         @db.VarChar(120)
  status        WithdrawStatus @default(REQUESTED)
  rejectNote    String?        @db.VarChar(255)
  processedAt   DateTime?
  createdAt     DateTime       @default(now())
}

model Claim {
  id             Int         @id @default(autoincrement())
  orderItemId    Int
  buyerEmail     String      @db.VarChar(160)
  reason         String      @db.Text
  status         ClaimStatus @default(OPEN)
  previousStatus OrderStatus
  resolvedNote   String?     @db.VarChar(255)
  createdAt      DateTime    @default(now())
  updatedAt      DateTime    @updatedAt
  orderItem      OrderItem   @relation(fields: [orderItemId], references: [id])
  messages       ClaimMessage[]
}

model ClaimMessage {
  id          Int      @id @default(autoincrement())
  claimId     Int
  senderRole  String   @db.VarChar(10)
  body        String   @db.Text
  evidenceUrl String?  @db.VarChar(255)
  createdAt   DateTime @default(now())
  claim       Claim    @relation(fields: [claimId], references: [id])
}

model Review {
  id          Int          @id @default(autoincrement())
  productId   Int
  orderItemId Int          @unique
  buyerName   String       @db.VarChar(120)
  rating      Int
  body        String       @db.VarChar(1000)
  status      ReviewStatus @default(PUBLISHED)
  createdAt   DateTime     @default(now())
  product     Product      @relation(fields: [productId], references: [id])
}

model ChatThread {
  id              Int      @id @default(autoincrement())
  productId       Int
  sellerId        Int
  buyerName       String   @db.VarChar(120)
  buyerEmail      String   @db.VarChar(160)
  accessTokenHash String   @db.VarChar(64)
  createdAt       DateTime @default(now())
  product         Product  @relation(fields: [productId], references: [id])
  messages        ChatMessage[]
}

model ChatMessage {
  id         Int      @id @default(autoincrement())
  threadId   Int
  senderRole String   @db.VarChar(10)
  body       String   @db.VarChar(1000)
  createdAt  DateTime @default(now())
  thread     ChatThread @relation(fields: [threadId], references: [id])
}

model Banner {
  id        Int       @id @default(autoincrement())
  title     String    @db.VarChar(120)
  imageUrl  String    @db.VarChar(255)
  linkUrl   String?   @db.VarChar(255)
  sortOrder Int       @default(0)
  isActive  Boolean   @default(true)
  startsAt  DateTime?
  endsAt    DateTime?
}

model SponsorSlot {
  id        Int           @id @default(autoincrement())
  sellerId  Int
  startsAt  DateTime
  endsAt    DateTime
  status    SponsorStatus @default(REQUESTED)
  createdAt DateTime      @default(now())
  @@index([status, startsAt, endsAt])
}

model BlogPost {
  id              Int        @id @default(autoincrement())
  title           String     @db.VarChar(120)
  slug            String     @unique @db.VarChar(140)
  excerpt         String     @db.VarChar(255)
  body            String     @db.Text
  metaDescription String     @db.VarChar(160)
  coverUrl        String?    @db.VarChar(255)
  status          BlogStatus @default(DRAFT)
  publishedAt     DateTime?
  createdAt       DateTime   @default(now())
}

model NotificationLog {
  id        Int      @id @default(autoincrement())
  channel   String   @db.VarChar(10)
  recipient String   @db.VarChar(160)
  template  String   @db.VarChar(60)
  status    String   @db.VarChar(10)
  createdAt DateTime @default(now())
}
```

Catatan skema: kolom `Order.previousStatus` dan `Claim.previousStatus` dipakai saat sengketa. Tabel `ledger_entries` adalah sumber kebenaran saldo. Kolom `balanceHeld` dan `balanceAvailable` pada tabel penjual dan affiliate adalah nilai turunan yang selalu dihitung ulang dari ledger dalam satu transaksi database.

### Variabel Lingkungan (`.env.example`)

```env
# ===== Backend (NestJS) =====
NODE_ENV=development
APP_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3000
PORT=4000

DATABASE_URL=mysql://lootgim:password_kuat@localhost:3306/lootgim
REDIS_URL=redis://localhost:6379

JWT_ACCESS_SECRET=ganti_dengan_string_acak_panjang
JWT_REFRESH_SECRET=ganti_dengan_string_acak_lain
ADMIN_SEED_EMAIL=admin@lootgim.id
ADMIN_SEED_PASSWORD=ganti_saat_seed

STOCK_ENCRYPTION_KEY=32_byte_base64_untuk_aes_256_gcm

# Aturan bisnis
ESCROW_AUTO_RELEASE_HOURS=48
AFFILIATE_COOKIE_DAYS=7
WITHDRAW_MIN_AMOUNT=50000
TOPUP_MARGIN_RUPIAH=0
DIGIFLAZZ_PRICELIST_MINUTES=30
DIGIFLAZZ_RECHECK_MAX=5
DIGIFLAZZ_RECHECK_SECONDS=60

# Midtrans
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxx
MIDTRANS_IS_PRODUCTION=false

# Digiflazz (supplier PPOB)
DIGIFLAZZ_USERNAME=username_digiflazz
DIGIFLAZZ_API_KEY=api_key_digiflazz
DIGIFLAZZ_WEBHOOK_SECRET=secret_webhook_digiflazz

# Notifikasi email
SMTP_HOST=smtp.contoh.id
SMTP_PORT=587
SMTP_USER=notif@lootgim.id
SMTP_PASS=password_smtp
SMTP_FROM="LootGim <notif@lootgim.id>"

# Notifikasi WhatsApp (penyedia belum ditetapkan, perlu konfirmasi user)
WA_API_URL=
WA_API_TOKEN=

# ===== Frontend (Next.js) =====
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxx
NEXT_PUBLIC_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js
```

### Rancangan Docker di VPS

- Layanan Docker Compose: `frontend` (Next.js), `backend` (NestJS dan worker BullMQ dalam dua proses), `mysql` (MySQL 8), `redis` (Redis 7), dan `nginx` (reverse proxy dan SSL).
- Volume: `mysql_data` untuk data database, `uploads` untuk bukti klaim, KTP, dan banner.
- Migrasi Prisma dijalankan sebelum backend start.

---

## 11. Tahapan Pengerjaan & Task Breakdown (Actionable Work Breakdown Structure)

_Daftar tugas terstruktur dan terurut (Atomic Tasks) dengan format checklist markdown `- [ ] **Task X.Y**`. Dirancang khusus agar pengguna dapat menginstruksikan AI Coding Assistant (Antigravity, Cursor, Claude Code, Roo Code, dll.) untuk mengeksekusi proyek langkah demi langkah secara terukur, modular, dan bebas dari kehabisan context window._

### Tahap 1: Fondasi Proyek, UI/UX, & Semua Halaman (Dummy Data)

_Tujuan: Membangun seluruh antarmuka visual secara 100% lengkap dan responsif menggunakan data dummy sebelum menyentuh database._

- [ ] **Task 1.1 (Foundations & Design System)**: Buat proyek Next.js 15 (TypeScript, App Router) di folder `frontend/`. Pasang Tailwind CSS 4, next-intl (locale `id` dan `en`), next-themes, font Plus Jakarta Sans dan JetBrains Mono. Terapkan token warna brand-50 sampai brand-900 dan warna status dari Bab 4.
- [ ] **Task 1.2 (Komponen Dasar)**: Buat komponen Button, Input, Select, Badge, Card, Modal, Countdown, Toast, Skeleton, dan EmptyState. Setiap komponen punya state hover, focus terlihat, active, disabled, loading, empty, dan error.
- [ ] **Task 1.3 (Layout Publik)**: Buat Layout Publik dengan header (logo, menu Katalog, Top-up, Leaderboard, Blog, Cek Invoice, Masuk, keranjang, pilihan bahasa, toggle mode gelap dan terang) dan footer, sesuai Bab 7.
- [ ] **Task 1.4 (Beranda `/`)**: Buat halaman beranda dengan banner dummy, flash sale dummy dengan hitung mundur, kategori, Toko Unggulan (label Sponsor), dan produk terlaris dari data dummy Bab 9.
- [ ] **Task 1.5 (Katalog `/katalog` dan `/katalog/[kategori]`)**: Buat daftar produk dengan filter harga, rating, dan sorting (terlaris, termurah, terbaru). Kontrol filter memperbarui hasil tanpa reload, dengan state loading dan empty.
- [ ] **Task 1.6 (Detail Produk `/produk/[slug]`)**: Buat tabel perbandingan penjual dengan harga, rating toko, lencana verified, varian, garansi (hari), jumlah terjual, ulasan, tombol beli, dan tombol "Chat penjual". Tampilkan countdown flash sale bila ada.
- [ ] **Task 1.7 (Halaman Toko `/toko/[slug]`)**: Buat profil toko dengan lencana verified dan daftar produk aktif dummy.
- [ ] **Task 1.8 (Keranjang `/keranjang` dan Checkout `/checkout`)**: Buat keranjang berbasis localStorage (maksimal 10 baris) dan form checkout (nama, email, nomor WhatsApp, kode voucher). Validasi sesuai Bagian C Bab 6.
- [ ] **Task 1.9 (Pembayaran `/pembayaran/[invoice]`)**: Buat halaman status pembayaran dummy dengan area jendela pembayaran (placeholder yang jelas terlihat sebagai placeholder) dan status `pending_payment`, `paid`, `expired`, `failed`.
- [ ] **Task 1.10 (Cek Invoice `/cek-invoice`)**: Buat form input nomor invoice dengan validasi format `LG-YYMMDD-XXXXXX` dan tampilan status dummy.
- [ ] **Task 1.11 (Detail Pesanan `/pesanan/[invoice]`)**: Buat halaman pesanan dummy berisi kode terkirim (ditampilkan tersamar), tombol "Pesanan diterima", form klaim garansi (alasan minimal 20 karakter, unggah bukti), dan form ulasan.
- [ ] **Task 1.12 (Chat Pembeli `/chat/[token]`)**: Buat antarmuka percakapan dummy dengan kolom balasan maksimal 1000 karakter.
- [ ] **Task 1.13 (Top-up `/topup`, `/topup/[kategori]`, `/topup/[kategori]/[sku]`)**: Buat tiga halaman top-up dengan kategori Pulsa, Paket Data, Token PLN, Top Up Game, daftar produk dummy, dan form input nomor tujuan.
- [ ] **Task 1.14 (Leaderboard `/leaderboard`)**: Buat dua tabel peringkat (10 penjual dan 10 affiliator) dengan data dummy minggu berjalan.
- [ ] **Task 1.15 (Blog `/blog` dan `/blog/[slug]`)**: Buat daftar artikel dan halaman artikel dengan dua artikel dummy dari Bab 9.
- [ ] **Task 1.16 (Autentikasi UI `/masuk`, `/daftar/penjual`, `/daftar/affiliate`)**: Buat form masuk dan dua form pendaftaran (penjual: email, kata sandi, nama toko, nama pemilik; affiliator: email, kata sandi, nama).
- [ ] **Task 1.17 (Layout Penjual dan Dashboard `/penjual`)**: Buat Layout Dashboard Penjual (sidebar responsif) dan halaman `/penjual` dengan kartu ringkasan (pesanan, omzet, saldo tertahan, saldo tersedia) berisi data dummy.
- [ ] **Task 1.18 (Verifikasi, Produk, dan Varian Penjual)**: Buat `/penjual/verifikasi` (pilihan KTP atau rekening), `/penjual/produk` (daftar), `/penjual/produk/baru` (form produk), dan `/penjual/produk/[id]` (form produk dan daftar varian).
- [ ] **Task 1.19 (Stok Otomatis UI `/penjual/produk/[id]/stok`)**: Buat area unggah berkas `.txt`, ringkasan hasil unggahan (diterima, disimpan, dilewati, total tersedia), dan daftar stok dummy.
- [ ] **Task 1.20 (Pesanan, Klaim, dan Chat Penjual)**: Buat `/penjual/pesanan`, `/penjual/klaim` (tombol Setujui klaim dan formulir balasan), dan `/penjual/chat` dengan data dummy.
- [ ] **Task 1.21 (Flash Sale, Iklan, dan Penarikan Penjual)**: Buat `/penjual/flash-sale` (form harga, mulai, selesai), `/penjual/iklan` (form periode tayang), dan `/penjual/penarikan` (form jumlah, tujuan, nomor rekening, dan tabel riwayat dummy).
- [ ] **Task 1.22 (Dashboard Affiliator `/affiliate`)**: Buat layout affiliator dan halaman dengan link referral, tabel klik dan pesanan dummy, saldo tertahan, saldo tersedia, dan form penarikan.
- [ ] **Task 1.23 (Layout Admin dan Dashboard `/admin`)**: Buat Layout Admin (sidebar) dan halaman `/admin` dengan ringkasan dummy (penjual menunggu, klaim terbuka, penarikan menunggu).
- [ ] **Task 1.24 (Admin Penjual `/admin/penjual`)**: Buat tabel penjual dengan status, tombol lihat dokumen, setujui, tolak (dengan catatan), dan blokir.
- [ ] **Task 1.25 (Admin Sengketa `/admin/sengketa`)**: Buat daftar klaim terbuka dan dieskalasi, panel bukti dan percakapan, serta tombol keputusan `RESOLVED_BUYER` dan `RESOLVED_SELLER` dengan catatan minimal 10 karakter.
- [ ] **Task 1.26 (Admin Komisi `/admin/komisi`)**: Buat tabel kategori dengan kolom persentase komisi platform dan validasi rentang 0 sampai 30 persen.
- [ ] **Task 1.27 (Admin Moderasi `/admin/moderasi`)**: Buat dua tab (produk dan ulasan) dengan tombol ubah status sesuai Bagian X Bab 6.
- [ ] **Task 1.28 (Admin Keuangan `/admin/keuangan`)**: Buat filter rentang tanggal, kartu ringkasan (total transaksi, komisi platform, komisi affiliate, penarikan, refund), dan daftar permintaan penarikan dengan tombol tandai PAID atau REJECTED.
- [ ] **Task 1.29 (Admin Banner, Flash Sale, Sponsor, dan Voucher)**: Buat `/admin/banner` (form dan daftar), `/admin/flash-sale` (daftar dan tombol nonaktifkan), `/admin/sponsor` (daftar pengajuan dengan tombol setujui atau tolak), dan `/admin/voucher` (form dan daftar kode).
- [ ] **Task 1.30 (Admin Blog `/admin/blog`)**: Buat daftar artikel dan editor (judul, slug, ringkasan, isi Markdown, meta deskripsi, gambar sampul, status Draft atau Published).

### Tahap 2: Database, Backend, & Logika Fitur

_Tujuan: Menghidupkan seluruh fitur dengan database MySQL, API NestJS, dan antrean BullMQ sesuai Bab 6 dan Bab 10._

- [ ] **Task 2.1 (Setup Backend NestJS)**: Buat proyek NestJS 10 di folder `backend/`. Pasang Prisma, @nestjs/bullmq, ioredis, @nestjs/jwt, bcrypt, class-validator, @nestjs/throttler, helmet, dan nodemailer. Atur ConfigModule membaca `.env` dan ValidationPipe global.
- [ ] **Task 2.2 (Skema Prisma dan Migrasi)**: Tulis `schema.prisma` sesuai Bab 10 lalu jalankan migrasi ke MySQL. Tambahkan model `vouchers` dan `topup_products` bila belum ada di skema. Jalankan seed admin dari `ADMIN_SEED_EMAIL`.
- [ ] **Task 2.3 (Autentikasi dan Guard Peran)**: Buat endpoint `POST /api/auth/login`, `POST /api/auth/register/seller`, `POST /api/auth/register/affiliate`, `POST /api/auth/logout`. Simpan JWT di cookie httpOnly. Buat RolesGuard (`SELLER`, `AFFILIATE`, `ADMIN`). Terapkan rate limit login 5 percobaan per 15 menit.
- [ ] **Task 2.4 (Verifikasi dan Blokir Penjual)**: Buat endpoint `PATCH /api/admin/sellers/:id/verify` (setujui, tolak dengan catatan) dan `PATCH /api/admin/sellers/:id/block`. Penjual `BLOCKED` menyembunyikan produknya. Tabel `sellers`. Unggah KTP di `POST /api/seller/verification` dengan validasi JPG, PNG, maksimal 5 MB.
- [ ] **Task 2.5 (Kategori dan Komisi Platform)**: Buat endpoint `GET /api/categories` dan `PATCH /api/admin/categories/:id/commission` (0 sampai 30 persen). Tabel `categories`. Seed kategori AI & Tools, Game, Software, Lainnya, dan kategori top-up.
- [ ] **Task 2.6 (Katalog API dengan Cache Redis)**: Buat `GET /api/catalog/products` dengan parameter kategori, harga minimal dan maksimal, rating minimal, sort (terlaris, termurah, terbaru), dan paginasi. Cache 60 detik di Redis. Hapus cache saat produk berubah. Tabel `products`, `product_variants`.
- [ ] **Task 2.7 (Manajemen Produk dan Varian)**: Buat endpoint `POST /api/seller/products`, `PATCH /api/seller/products/:id`, `POST /api/seller/products/:id/variants`, `PATCH /api/seller/variants/:id`, dan `POST /api/seller/products/:id/publish`. Terapkan aturan validasi Bagian N Bab 6. Tabel `products`, `product_variants`.
- [ ] **Task 2.8 (Stok Otomatis)**: Buat endpoint `POST /api/seller/variants/:id/stock-upload` yang membaca berkas `.txt` (satu kode per baris), membuang baris kosong, mengecek duplikat dengan `code_hash`, mengenkripsi kode dengan AES-256-GCM, dan mengembalikan ringkasan hasil. Tabel `stock_items`.
- [ ] **Task 2.9 (Keranjang, Checkout, dan Voucher)**: Buat endpoint `POST /api/checkout` yang memvalidasi item, menghitung total, memvalidasi kode voucher di tabel `vouchers` (nilai tidak melebihi subtotal), membuat pesanan `pending_payment` di tabel `orders` dan `order_items`, serta mengunci stok (`RESERVED`). Rate limit 10 permintaan per menit.
- [ ] **Task 2.10 (Midtrans: Snap dan Webhook)**: Buat pemanggilan Snap API Midtrans untuk membuat transaksi dengan `order_id` berisi nomor invoice dan `gross_amount` berisi total. Simpan hasil di tabel `payments`. Buat endpoint webhook `POST /api/webhooks/midtrans` dengan verifikasi signature SHA-512 dan pemetaan status (settlement dan capture menjadi `paid`, deny, cancel, failure menjadi `failed`, expire menjadi `expired`). Proses bersifat idempoten.
- [ ] **Task 2.11 (Pengiriman, Escrow, dan Auto-Release)**: Buat job BullMQ `deliver-order` yang mengubah stok `RESERVED` menjadi `SOLD`, menulis `order_items.escrow_status = HELD`, menghitung `releaseAt`, mencatat ledger `HOLD`, dan mengubah pesanan menjadi `delivered`. Buat job tertunda `auto-release` (48 jam dari `ESCROW_AUTO_RELEASE_HOURS`) yang mencairkan dana bila tidak ada sengketa. Buat endpoint `POST /api/orders/:invoice/confirm` untuk pembeli. Tabel `orders`, `order_items`, `stock_items`, `ledger_entries`.
- [ ] **Task 2.12 (Akses Pesanan dan Cek Invoice)**: Buat `GET /api/orders/:invoice/status` (publik, hanya status tanpa kode) dengan rate limit 20 per menit per IP. Buat `GET /api/orders/:invoice?token=` yang mengembalikan kode stok terdekripsi hanya bila hash token cocok. Tabel `orders`.
- [ ] **Task 2.13 (Klaim Garansi dan Mediasi)**: Buat endpoint `POST /api/orders/:invoice/claims` (validasi garansi, ubah status pesanan ke `disputed`, simpan `previousStatus`), `POST /api/seller/claims/:id/respond`, `POST /api/seller/claims/:id/approve`, `POST /api/orders/claims/:id/escalate` (pembeli minta mediasi), dan `POST /api/admin/claims/:id/decide`. Keputusan `RESOLVED_BUYER` memanggil refund Midtrans dan mencatat `REFUND_DEDUCT`. Tabel `claims`, `claim_messages`, `refunds`.
- [ ] **Task 2.14 (Chat Pembeli dan Penjual)**: Buat `POST /api/chat/threads` (membuat thread dan mengirim tautan akses via email), `POST /api/chat/:token/messages`, `GET /api/chat/:token`, dan `POST /api/seller/chat/:threadId/messages`. Tabel `chat_threads`, `chat_messages`.
- [ ] **Task 2.15 (Flash Sale)**: Buat `POST /api/seller/flash-sales` dan `GET /api/catalog/flash-sales/active` dengan validasi harga lebih kecil dari harga normal dan waktu selesai setelah waktu mulai. Buat `PATCH /api/admin/flash-sales/:id/disable`. Harga flash sale dipakai saat checkout bila periode aktif. Tabel `flash_sales`.
- [ ] **Task 2.16 (Notifikasi Email dan WhatsApp)**: Buat antrean `notifications` di BullMQ dengan percobaan ulang 3 kali. Kirim email via nodemailer. Buat adapter WhatsApp yang membaca `WA_API_URL` dan `WA_API_TOKEN`. Catat setiap pengiriman di tabel `notification_logs`. Pemicu: pembayaran berhasil, kode terkirim, klaim dibuka atau direspons, penarikan diproses.
- [ ] **Task 2.17 (Dashboard Penjual API)**: Buat `GET /api/seller/dashboard` (pesanan, omzet, saldo tertahan, saldo tersedia) dan `GET /api/seller/orders` (daftar dengan status dan rincian potongan). Sumber data `orders`, `order_items`, `ledger_entries`.
- [ ] **Task 2.18 (Penarikan Dana Penjual dan Affiliator)**: Buat `POST /api/seller/withdrawals`, `POST /api/affiliate/withdrawals`, `PATCH /api/admin/withdrawals/:id` (status `PAID` atau `REJECTED` dengan catatan). Pengajuan memindahkan saldo melalui `WITHDRAW_REQUEST`. Tolak bila di bawah `WITHDRAW_MIN_AMOUNT`. Tabel `withdrawals`, `ledger_entries`.
- [ ] **Task 2.19 (Iklan Sponsor dan Banner)**: Buat `POST /api/seller/sponsor-slots` (periode 1 sampai 30 hari, satu periode aktif per toko, hanya toko `VERIFIED`), `PATCH /api/admin/sponsor-slots/:id` (setujui atau tolak), `GET /api/home/sponsors`, dan CRUD banner `GET|POST|PATCH /api/admin/banners`. Tabel `sponsor_slots`, `banners`.
- [ ] **Task 2.20 (Ulasan dan Moderasi)**: Buat `POST /api/orders/:invoice/review` (hanya untuk item `delivered` atau `completed`, satu ulasan per item) dan `PATCH /api/admin/reviews/:id` serta `PATCH /api/admin/products/:id/status`. Hitung ulang `rating_avg` dan `review_count` saat ulasan berubah. Tabel `reviews`, `products`.
- [ ] **Task 2.21 (Referral Cookie dan Komisi Affiliate)**: Buat middleware yang membaca query `ref`, memvalidasi kode di tabel `affiliates`, dan menyimpan cookie `ref` selama `AFFILIATE_COOKIE_DAYS` hari. Saat checkout, catat `affiliate_id` dan hitung `affiliateFee` dari persentase produk. Saat pesanan `completed`, pindahkan komisi dari `HELD` ke `RELEASED`. Tabel `affiliates`, `order_items`, `ledger_entries`.
- [ ] **Task 2.22 (Leaderboard Mingguan di Redis)**: Setelah pesanan `completed`, jalankan `ZINCRBY` pada `lb:seller:{YYYY}W{ww}` dan `lb:affiliate:{YYYY}W{ww}`. Kurangi skor saat refund. Buat `GET /api/leaderboard` yang mengembalikan 10 teratas. Filter toko atau affiliator yang diblokir atau nonaktif.
- [ ] **Task 2.23 (Blog CRUD dan SEO Data)**: Buat `GET /api/blog`, `GET /api/blog/:slug` (hanya `PUBLISHED`), dan `POST|PATCH /api/admin/blog`. Validasi judul 10 sampai 120 karakter dan meta deskripsi 50 sampai 160 karakter. Tabel `blog_posts`.
- [ ] **Task 2.24 (Laporan Keuangan)**: Buat `GET /api/admin/reports/finance?from=&to=` yang mengembalikan total transaksi, komisi platform, komisi affiliate, penarikan `PAID`, dan refund. Data hanya dibaca dari `orders`, `order_items`, `withdrawals`, `refunds`.
- [ ] **Task 2.25 (Kode Voucher Admin)**: Buat `POST|PATCH|GET /api/admin/vouchers`. Validasi kode unik tanpa membedakan huruf besar dan kecil, nilai lebih kecil dari minimal belanja. Tabel `vouchers`.
- [ ] **Task 2.26 (Top-up Digiflazz: Price List, Transaksi, Webhook, Refund)**: Buat job terjadwal `topup-pricelist-sync` (setiap `DIGIFLAZZ_PRICELIST_MINUTES` menit) yang memanggil price list Digiflazz dengan sign MD5 (username, API key, "pricelist") dan memperbarui tabel `topup_products`. Buat job `topup-transaction` yang mengirim transaksi dengan `ref_id` sama dengan nomor invoice dan sign MD5 (username, API key, ref_id). Status `Sukses` menjadi `completed`. Status `Gagal` memanggil refund Midtrans dan menjadi `refunded`. Status `Pending` dijadwalkan cek ulang sesuai `DIGIFLAZZ_RECHECK_SECONDS` hingga `DIGIFLAZZ_RECHECK_MAX`. Buat `POST /api/webhooks/digiflazz` dengan verifikasi signature. Tabel `topup_products`, `topup_orders`, `refunds`.

### Tahap 3: Integrasi Lanjutan, Uji, SEO, & Deploy

_Tujuan: Menyambungkan layanan eksternal ke mode sandbox, menguji setiap fitur, dan merilis ke VPS._

- [ ] **Task 3.1 (Integrasi Midtrans Sandbox End-to-End)**: Uji alur bayar QRIS, VA, dan e-wallet di sandbox. Pastikan webhook menerima notifikasi, signature lolos, pesanan berubah ke `paid` lalu `delivered`, dan refund berjalan saat klaim disetujui.
- [ ] **Task 3.2 (Integrasi Digiflazz Sandbox)**: Uji sinkronisasi price list, transaksi Sukses, transaksi Gagal (memicu refund otomatis), dan transaksi Pending (memicu cek ulang dan webhook).
- [ ] **Task 3.3 (Integrasi Notifikasi)**: Uji pengiriman email SMTP dan adapter WhatsApp setelah penyedia ditetapkan user. Catat hasil di `notification_logs`.
- [ ] **Task 3.4 (Uji Alur Tiap Fitur Bab 2)**: Uji setiap fitur di Bab 2 "Yang Dikerjakan" satu per satu: katalog, produk, checkout, pembayaran, escrow 48 jam, pengiriman, cek invoice, klaim, chat, flash sale, notifikasi, mode dan bahasa, verifikasi toko, produk, stok, dashboard, penarikan, iklan, top-up, referral, leaderboard, blog, dan seluruh fitur admin. Perbaiki error dan pastikan tampilan responsif.
- [ ] **Task 3.5 (SEO dan Keamanan Final)**: Buat `sitemap.xml` dinamis, `robots.txt` sesuai Bab 8, metadata dan Open Graph per halaman, JSON-LD Product, `noindex` untuk halaman tautan akses. Verifikasi helmet, CORS, cookie httpOnly, dan rate limit aktif.
- [ ] **Task 3.6 (Docker dan Nginx)**: Buat `Dockerfile` untuk frontend dan backend, `docker-compose.yml` dengan layanan frontend, backend, mysql, redis, dan nginx, serta konfigurasi SSL. Jalankan migrasi Prisma sebelum backend start.
- [ ] **Task 3.7 (Build dan Deploy ke VPS)**: Build production, unggah image ke VPS, jalankan Docker Compose, arahkan domain ke Nginx, aktifkan SSL, ganti Midtrans dan Digiflazz ke mode production dengan `MIDTRANS_IS_PRODUCTION=true`, dan pastikan log backend dan worker dapat diakses.

---

## 12. Master Starter Prompt (Siap Coding untuk AI Agent)

_Salin prompt di bawah ini ke AI Coding Assistant (Google Antigravity / Cursor / Claude Code / GitHub Copilot / Roo Code / dll.) untuk memulai pengerjaan:_

```markdown
Halo! Kamu berperan sebagai Senior Fullstack Architect dan Lead Developer.
Saya ingin membangun aplikasi LootGim berdasarkan dokumen PRD ini.

Silakan baca file @PRD.md

ATURAN EKSEKUSI (WAJIB DIPATUHI):

1. Kerjakan secara ATOMIC: hanya satu Task kecil per putaran, dimulai dari Task 1.1, lalu 1.2, dan seterusnya sesuai urutan di Bab 11.
2. JANGAN PERNAH membuat semua kode atau file sekaligus. Kerjakan hanya file yang dibutuhkan oleh Task yang sedang berjalan.
3. Setiap selesai satu Task, laporkan secara singkat: file yang dibuat atau diubah, rute atau tabel yang tersentuh, dan cara saya mengecek hasilnya.
4. Setelah laporan, BERHENTI dan TUNGGU konfirmasi atau persetujuan saya sebelum mengerjakan Task berikutnya. Jangan lanjut tanpa jawaban "lanjut" dari saya.
5. Jangan membuat halaman placeholder atau teks "sedang dalam pengembangan". Setiap halaman di Bab 3 harus lengkap dengan data dummy sesuai Bab 9 pada Tahap 1.
6. Patuhi Tech Stack (Next.js TypeScript + Tailwind, NestJS REST, MySQL dengan Prisma, Redis + BullMQ, Midtrans, Digiflazz, Docker di VPS), skema database Bab 10, dan Pedoman UI/UX di Bab 4.
7. Jangan menambah fitur di luar Bab 2 "Yang Dikerjakan". Jika menemukan kebutuhan yang tidak tercantum di PRD, tanyakan dulu kepada saya.
8. Gunakan nama rute, nama tabel, nama field, status, dan variabel .env persis seperti di PRD.

Jika kamu sudah membaca dan memahami PRD, berikan ringkasan singkat pemahamanmu (maksimal 10 poin), sebutkan hal yang perlu saya konfirmasi, lalu tanyakan kesiapan saya untuk mulai dari Task 1.1.
```

---

PANDUAN PENULISAN UNTUK AI:

- Gunakan Bahasa Indonesia yang ramah, lugas, dan membumi.
- Selain dokumen PRD ini, jangan menambah tanda emoji di bagian mana pun.
- Pakai nama proyek, UI/UX Design System, dan tech stack pilihan user secara konsisten di seluruh bab.
- Semua klarifikasi user sudah diterapkan: escrow 48 jam, gateway Midtrans, stok satu kode per baris (teks), dan supplier Digiflazz.
- Hal yang belum ditetapkan user dan perlu konfirmasi sebelum produksi: penyedia API WhatsApp, nilai margin top-up Digiflazz, nilai minimal penarikan, dan bentuk kode voucher (nominal tetap).
