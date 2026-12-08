import type { Metadata } from "next";
import { ChatRoom } from "@/components/chat/ChatRoom";

interface PageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  return {
    title: `Chat Penjual (${token.slice(0, 8)}) | LootGim`,
    description: "Layanan perpesanan pembeli dan penjual terenkripsi di LootGim.",
    robots: "noindex",
  };
}

export default async function ChatPage({ params }: PageProps) {
  const { token } = await params;

  return <ChatRoom token={token} />;
}

