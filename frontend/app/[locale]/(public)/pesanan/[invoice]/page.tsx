import type { Metadata } from "next";
import { PesananDetailClient } from "@/components/order/PesananDetailClient";

interface PageProps {
  params: Promise<{ invoice: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { invoice } = await params;
  return {
    title: `Pesanan ${invoice} | LootGim`,
    description: "Detail pesanan dan pengiriman kode produk digital LootGim.",
    robots: "noindex",
  };
}

export default async function PesananPage({ params }: PageProps) {
  const { invoice } = await params;
  return <PesananDetailClient invoice={invoice} />;
}
