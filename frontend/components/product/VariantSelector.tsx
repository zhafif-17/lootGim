"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn, formatRupiah } from "@/lib/utils";
import { createChatThread, type PublicProductVariant } from "@/lib/api";
import { useCart } from "@/hooks/useCart";
import { Countdown } from "@/components/ui/Countdown";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export type SelectableVariant = PublicProductVariant & {
  stock: number;
  isActive: boolean;
};

interface VariantSelectorProps {
  product: {
    id: number;
    name: string;
    slug: string;
    sellerId: number;
    sellerName: string;
    imageUrl?: string | null;
    warrantyDays?: number;
    categorySlug?: string;
  };
  variants: SelectableVariant[];
  flashEndsAt: string | null;
  serverTime?: string;
}

const BUYER_CHAT_IDENTITY_KEY = "lootgim_buyer_chat_identity";

export function VariantSelector({
  product,
  variants,
  flashEndsAt,
  serverTime,
}: VariantSelectorProps) {
  const [selected, setSelected] = useState<number | null>(
    variants.find((v) => v.isActive && v.stock > 0)?.id ??
      variants.find((v) => v.isActive)?.id ??
      null
  );
  const [flashExpired, setFlashExpired] = useState(false);
  const { addItem } = useCart();
  const { toast } = useToast();
  const router = useRouter();

  const [chatOpen, setChatOpen] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [chatError, setChatError] = useState("");
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BUYER_CHAT_IDENTITY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { name?: string; email?: string };
        if (parsed.name) setBuyerName(parsed.name);
        if (parsed.email) setBuyerEmail(parsed.email);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const active = variants.filter((v) => v.isActive);
  const selectedVariant = active.find((v) => v.id === selected) ?? null;
  const activeFlashEnd = selectedVariant?.flashEndsAt ?? flashEndsAt;
  const hasFlash = !flashExpired && !!selectedVariant?.flashPrice && !!activeFlashEnd;
  const displayPrice = hasFlash
    ? selectedVariant!.flashPrice!
    : (selectedVariant?.price ?? 0);

  useEffect(() => {
    setFlashExpired(false);
  }, [selected, activeFlashEnd]);

  const handleAddToCart = () => {
    if (!selectedVariant) return;

    const result = addItem({
      variantId: selectedVariant.id,
      productName: product.name,
      variantName: selectedVariant.name,
      price: displayPrice,
      qty: 1,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      slug: product.slug,
      maxStock: selectedVariant.stock,
      imageUrl: product.imageUrl ?? null,
      warrantyDays: product.warrantyDays,
      categorySlug: product.categorySlug,
    });

    if (!result.ok) {
      if (result.reason === "max_stock") {
        toast(
          `Jumlah di keranjang sudah mencapai batas stok (${selectedVariant.stock}).`,
          "warning"
        );
      } else {
        toast("Keranjang maksimal berisi 10 varian berbeda.", "warning");
      }
      return;
    }

    toast(`${selectedVariant.name} ditambahkan ke keranjang.`, "success");
  };

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = buyerName.trim();
    const cleanEmail = buyerEmail.trim();
    const cleanInitial = initialMessage.trim();

    if (cleanName.length < 2) {
      setChatError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setChatError("Format email tidak valid.");
      return;
    }
    if (cleanInitial.length > 1000) {
      setChatError("Pesan pembuka maksimal 1000 karakter.");
      return;
    }

    setStartingChat(true);
    setChatError("");
    try {
      const res = await createChatThread({
        productId: product.id,
        buyerName: cleanName,
        buyerEmail: cleanEmail,
        ...(cleanInitial ? { initialMessage: cleanInitial } : {}),
      });

      try {
        localStorage.setItem(
          BUYER_CHAT_IDENTITY_KEY,
          JSON.stringify({ name: cleanName, email: cleanEmail })
        );
      } catch {
        // Ignore storage error
      }

      toast(
        res.emailSent
          ? "Tautan percakapan dikirim ke email Anda."
          : "Ruang chat siap. Simpan tautan halaman chat ini untuk kembali nanti.",
        "success"
      );
      setChatOpen(false);
      router.push(
        `/chat/${encodeURIComponent(res.accessToken)}` as Parameters<
          typeof router.push
        >[0]
      );
    } catch (err: any) {
      setChatError(err?.body?.message ?? "Gagal memulai chat dengan penjual.");
    } finally {
      setStartingChat(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Flash sale timer */}
      {hasFlash && activeFlashEnd && (
        <div className="flex items-center gap-2 rounded-btn bg-red-50 border border-red-200 px-3 py-2">
          <span className="text-sm font-medium text-status-error">Flash Sale</span>
          <Countdown
            endsAt={activeFlashEnd}
            serverTime={serverTime}
            onExpire={() => setFlashExpired(true)}
            label="Berakhir dalam"
          />
        </div>
      )}

      {/* Variant buttons */}
      <fieldset>
        <legend className="text-sm font-semibold text-text-primary mb-2">
          Pilih Varian
        </legend>
        <div className="flex flex-wrap gap-2">
          {active.map((v) => {
            const isSelected = v.id === selected;
            const outOfStock = v.stock === 0;
            return (
              <button
                key={v.id}
                type="button"
                disabled={outOfStock}
                onClick={() => setSelected(v.id)}
                aria-pressed={isSelected}
                className={cn(
                  "relative min-h-[44px] rounded-btn border px-4 py-2 text-sm font-medium transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-1",
                  isSelected
                    ? "border-brand-700 bg-brand-50 text-brand-700"
                    : "border-surface-border bg-surface-card text-text-primary hover:border-brand-300",
                  outOfStock
                    ? "cursor-not-allowed opacity-40 line-through"
                    : "cursor-pointer"
                )}
              >
                {v.name}
                {v.stock > 0 && v.stock <= 10 && (
                  <span className="ml-1.5 text-xs text-status-warning">
                    (sisa {v.stock})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Price display */}
      {selectedVariant && (
        <div className="flex flex-col gap-0.5">
          {hasFlash ? (
            <>
              <p className="text-2xl font-bold text-status-error">
                {formatRupiah(displayPrice)}
              </p>
              <p className="text-sm text-text-secondary line-through">
                {formatRupiah(selectedVariant.price)}
              </p>
            </>
          ) : (
            <p className="text-2xl font-bold text-brand-700">
              {formatRupiah(displayPrice)}
            </p>
          )}
        </div>
      )}

      {/* Add to cart */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={handleAddToCart}
        disabled={!selectedVariant || selectedVariant.stock === 0}
      >
        {selectedVariant?.stock === 0 ? "Stok habis" : "Tambah ke keranjang"}
      </Button>

      {/* Chat seller */}
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        onClick={() => setChatOpen(true)}
      >
        Chat penjual
      </Button>

      <Modal
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        title={`Chat ${product.sellerName}`}
      >
        <form onSubmit={handleStartChat} className="flex flex-col gap-4">
          <p className="text-xs text-text-secondary leading-relaxed">
            Masukkan nama dan email Anda untuk membuka ruang chat produk{" "}
            <strong className="text-text-primary">{product.name}</strong>.
            Tautan akses percakapan juga akan dikirim ke email Anda.
          </p>

          <Input
            label="Nama Anda"
            placeholder="Budi Pembeli"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            required
          />

          <Input
            label="Alamat Email"
            type="email"
            placeholder="nama@domain.com"
            value={buyerEmail}
            onChange={(e) => setBuyerEmail(e.target.value)}
            required
          />

          <div>
            <label
              htmlFor="chat-initial-message"
              className="text-sm font-medium text-text-primary mb-1 block"
            >
              Pertanyaan Awal (opsional, maks. 1000 karakter)
            </label>
            <textarea
              id="chat-initial-message"
              rows={3}
              maxLength={1000}
              value={initialMessage}
              onChange={(e) => setInitialMessage(e.target.value)}
              placeholder="Contoh: Apakah akun ini bisa dipakai di Windows dan Mac?"
              className="w-full rounded-input border border-surface-border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:border-brand-700 focus-visible:outline-none"
            />
          </div>

          {chatError && (
            <p role="alert" className="text-xs text-status-error">
              {chatError}
            </p>
          )}

          <div className="flex justify-end gap-2 mt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setChatOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={startingChat}>
              Mulai Chat
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
