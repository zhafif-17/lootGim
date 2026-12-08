import type { Metadata } from "next";
import { AdminBlogClient } from "@/components/admin/AdminBlogClient";

export const metadata: Metadata = {
  title: "Manajemen Blog & Artikel SEO | Admin LootGim",
  robots: "noindex",
};

export default function AdminBlogPage() {
  return <AdminBlogClient />;
}

