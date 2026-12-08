import type { Metadata } from "next";
import { PembayaranClient } from "@/components/payment/PembayaranClient";

interface PageProps {
  params: Promise<{ invoice: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { invoice } = await params;
  return {
    title: `Pembayaran ${invoice} | LootGim`,
    description: "Halaman status pembayaran pesanan LootGim.",
    robots: "noindex",
  };
}

export default async function PembayaranPage({ params }: PageProps) {
  const { invoice } = await params;
  return <PembayaranClient invoice={invoice} />;
}
