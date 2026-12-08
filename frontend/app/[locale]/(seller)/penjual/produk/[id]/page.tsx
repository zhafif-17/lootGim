import type { Metadata } from "next";
import { EditProductClient } from "@/components/seller/EditProductClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Edit Produk #${id} | Dashboard Penjual`,
    robots: "noindex",
  };
}

export default async function EditProdukPage({ params }: PageProps) {
  const { id } = await params;
  return <EditProductClient productId={Number(id)} />;
}
