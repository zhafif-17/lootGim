import type { Metadata } from "next";
import { SellerProductsClient } from "@/components/seller/SellerProductsClient";

export const metadata: Metadata = {
  title: "Kelola Produk | Dashboard Penjual LootGim",
  robots: "noindex",
};

export default function ProdukPenjualPage() {
  return <SellerProductsClient />;
}
