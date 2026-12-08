import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { DUMMY_BLOG_POSTS } from "@/lib/dummy-data";
import { BookOpen, Calendar, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Blog & Panduan Produk Digital | LootGim",
  description:
    "Kumpulan tips, tutorial aktivasi, cara beli akun aman, dan panduan produk digital di LootGim.",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function BlogListPage() {
  const posts = DUMMY_BLOG_POSTS.filter((p) => p.status === "PUBLISHED");

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="flex items-center gap-2 font-bold text-text-primary text-[clamp(1.125rem,5vw,1.5rem)]! sm:text-2xl! leading-tight! whitespace-nowrap">
          <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-brand-700" aria-hidden="true" />
          <span>Blog &amp; Edukasi Digital</span>
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Panduan keamanan, tutorial aktivasi lisensi, dan wawasan produk digital terkini.
        </p>
      </div>

      {/* Post grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <article
            key={post.id}
            className="flex flex-col justify-between rounded-card border border-surface-border bg-surface-card p-6 shadow-card hover:border-brand-300 transition-colors"
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-3">
                <Calendar size={13} />
                <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              </div>

              <h2 className="text-base! sm:text-lg! font-bold text-text-primary leading-snug! line-clamp-3 hover:text-brand-700 transition-colors">
                <Link href={`/blog/${post.slug}`} className="focus-visible:outline-2 focus-visible:outline-brand-700 rounded">
                  {post.title}
                </Link>
              </h2>

              <p className="mt-2.5 text-sm text-text-secondary line-clamp-3 leading-relaxed">
                {post.excerpt}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-surface-border">
              <Link
                href={`/blog/${post.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
              >
                Baca selengkapnya
                <ArrowRight size={14} />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

