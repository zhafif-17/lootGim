import type { Metadata } from "next";
import { ManageStockClient } from "@/components/seller/ManageStockClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Kelola Stok #${id} | Dashboard Penjual`,
    robots: "noindex",
  };
}

export default async function StokProdukPage({ params }: PageProps) {
  const { id } = await params;
  return <ManageStockClient productId={Number(id)} />;
}
