import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { DUMMY_BLOG_POSTS } from "@/lib/dummy-data";
import { ArrowLeft, Calendar, User, ShieldCheck } from "lucide-react";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = DUMMY_BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return { title: "Artikel Tidak Ditemukan | LootGim" };

  return {
    title: `${post.title} | Blog LootGim`,
    description: post.metaDescription || post.excerpt,
    openGraph: {
      title: post.title,
      description: post.metaDescription || post.excerpt,
      type: "article",
      publishedTime: post.publishedAt,
    },
  };
}

// Simple markdown-to-HTML parser for dummy posts
function renderDummyMarkdown(content: string) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let paragraphBuffer: string[] = [];

  const flushParagraph = (key: number) => {
    if (paragraphBuffer.length > 0) {
      elements.push(
        <p key={`p-${key}`} className="text-base text-text-primary leading-relaxed mb-4">
          {paragraphBuffer.join(" ")}
        </p>
      );
      paragraphBuffer = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph(idx);
      return;
    }

    if (trimmed.startsWith("# ")) {
      flushParagraph(idx);
      // Skip top-level h1 since page already has h1 header
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushParagraph(idx);
      elements.push(
        <h2 key={`h2-${idx}`} className="text-lg! sm:text-xl! font-bold text-text-primary leading-snug! mt-6 mb-3">
          {trimmed.replace("## ", "")}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushParagraph(idx);
      elements.push(
        <h3 key={`h3-${idx}`} className="text-base! sm:text-lg! font-semibold text-text-primary leading-snug! mt-4 mb-2">
          {trimmed.replace("### ", "")}
        </h3>
      );
      return;
    }

    paragraphBuffer.push(trimmed);
  });

  flushParagraph(lines.length);

  return elements;
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = DUMMY_BLOG_POSTS.find(
    (p) => p.slug === slug && p.status === "PUBLISHED"
  );

  if (!post) notFound();

  return (
    <div className="mx-auto max-w-screen-md px-4 py-8 sm:px-6">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 mb-6 cursor-pointer"
      >
        <ArrowLeft size={16} />
        Kembali ke Blog
      </Link>

      <article className="rounded-card border border-surface-border bg-surface-card p-6 sm:p-10 shadow-card">
        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary mb-4 pb-4 border-b border-surface-border">
          <div className="flex items-center gap-1.5">
            <Calendar size={14} />
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          </div>
          <div className="flex items-center gap-1.5">
            <User size={14} />
            <span>Tim Editorial LootGim</span>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-xl! sm:text-2xl! md:text-3xl! font-bold text-text-primary leading-snug! mb-6">
          {post.title}
        </h1>

        {/* Body content */}
        <div className="prose prose-sm max-w-none text-text-primary">
          {renderDummyMarkdown(post.body)}
        </div>

        {/* Safe notice */}
        <div className="mt-8 pt-6 border-t border-surface-border flex items-start gap-3 bg-brand-50/50 p-4 rounded-card">
          <ShieldCheck size={20} className="text-brand-700 shrink-0 mt-0.5" />
          <p className="text-xs text-text-secondary leading-relaxed">
            Ingin belanja lisensi atau voucher tanpa risiko? Gunakan sistem escrow LootGim.
            Dana ditahan aman sampai Anda memverifikasi kode berfungsi dengan baik.
          </p>
        </div>
      </article>
    </div>
  );
}

