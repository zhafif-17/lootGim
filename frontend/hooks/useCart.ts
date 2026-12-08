"use client";

import { useState, useEffect } from "react";

/** Cart item shape stored in localStorage */
export interface CartItem {
  variantId: number;
  productName: string;
  variantName: string;
  price: number;
  qty: number;
  sellerId: number;
  sellerName: string;
  slug: string;
  maxStock?: number;
  imageUrl?: string | null;
  warrantyDays?: number;
  categorySlug?: string;
}

export type AddCartResult =
  | { ok: true }
  | { ok: false; reason: "max_lines" | "max_stock" };

const CART_KEY = "lootgim-cart";

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(readCart());

    const handler = () => setItems(readCart());
    window.addEventListener("storage", handler);
    // Custom event for same-tab updates
    window.addEventListener("lootgim-cart-update", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("lootgim-cart-update", handler);
    };
  }, []);

  const save = (next: CartItem[]) => {
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    setItems(next);
    window.dispatchEvent(new Event("lootgim-cart-update"));
  };

  const addItem = (item: CartItem): AddCartResult => {
    const cart = readCart();
    const cap = Math.min(item.maxStock ?? 99, 99);
    if (cap <= 0) {
      return { ok: false, reason: "max_stock" };
    }

    const existing = cart.findIndex((i) => i.variantId === item.variantId);
    if (existing >= 0) {
      const currentQty = cart[existing].qty;
      if (currentQty >= cap) {
        return { ok: false, reason: "max_stock" };
      }
      cart[existing] = {
        ...cart[existing],
        price: item.price,
        maxStock: item.maxStock ?? cart[existing].maxStock,
        imageUrl: item.imageUrl !== undefined ? item.imageUrl : cart[existing].imageUrl,
        warrantyDays:
          item.warrantyDays !== undefined
            ? item.warrantyDays
            : cart[existing].warrantyDays,
        categorySlug: item.categorySlug ?? cart[existing].categorySlug,
        qty: Math.min(currentQty + item.qty, cap),
      };
      save(cart);
    } else {
      if (cart.length >= 10) {
        return { ok: false, reason: "max_lines" }; // max 10 baris
      }
      save([...cart, { ...item, qty: Math.min(item.qty, cap) }]);
    }
    return { ok: true };
  };

  const removeItem = (variantId: number) =>
    save(readCart().filter((i) => i.variantId !== variantId));

  const updateQty = (variantId: number, qty: number) =>
    save(
      readCart().map((i) => {
        if (i.variantId !== variantId) return i;
        const cap = Math.min(i.maxStock ?? 99, 99);
        return { ...i, qty: Math.max(1, Math.min(qty, cap)) };
      })
    );

  const clearCart = () => save([]);

  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);

  return { items, count, subtotal, addItem, removeItem, updateQty, clearCart };
}

export function useCartCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => {
      const cart = readCart();
      setCount(cart.reduce((n, i) => n + i.qty, 0));
    };
    update();
    window.addEventListener("storage", update);
    window.addEventListener("lootgim-cart-update", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("lootgim-cart-update", update);
    };
  }, []);

  return count;
}

