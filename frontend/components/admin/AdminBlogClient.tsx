"use client";

import { useState, useMemo, useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { DUMMY_BLOG_POSTS, type DummyBlogPost } from "@/lib/dummy-data";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import {
  Plus,
  Search,
  Eye,
  Edit3,
  Trash2,
  ExternalLink,
  ArrowLeft,
  RotateCcw,
  Globe,
  FileText,
  Image as ImageIcon,
  X,
} from "lucide-react";

// ─── Validation Schema (PRD Bab 6 Bagian W) ───────────────────────────────────

const blogPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(10, "Judul minimal 10 karakter")
    .max(120, "Judul maksimal 120 karakter"),
  slug: z
    .string()
    .trim()
    .min(3, "Slug minimal 3 karakter")
    .max(140, "Slug maksimal 140 karakter")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)"
    ),
  excerpt: z
    .string()
    .trim()
    .min(20, "Ringkasan minimal 20 karakter")
    .max(255, "Ringkasan maksimal 255 karakter"),
  metaDescription: z
    .string()
    .trim()
    .min(50, "Meta deskripsi minimal 50 karakter untuk SEO")
    .max(160, "Meta deskripsi maksimal 160 karakter"),
  coverUrl: z
    .string()
    .trim()
    .max(255, "URL sampul maksimal 255 karakter")
    .refine(
      (val) => !val || val.startsWith("/") || /^https?:\/\/.+/.test(val),
      "Gunakan URL lengkap (https://...) atau path lokal (/images/...)"
    ),
  body: z
    .string()
    .trim()
    .min(50, "Isi artikel Markdown minimal 50 karakter"),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

type BlogFormValues = z.infer<typeof blogPostSchema>;
type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT";

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draf (Belum Tayang)" },
  { value: "PUBLISHED", label: "Published (Terbit Publik)" },
];

// Only original seeded posts resolve on the static /blog/[slug] route in Tahap 1.
const SEEDED_LIVE_SLUGS = new Set(
  DUMMY_BLOG_POSTS.filter((p) => p.status === "PUBLISHED").map((p) => p.slug)
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 140)
    .replace(/^-+|-+$/g, "");
}

function formatBlogDate(iso: string): string {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) {
    return "Belum diterbitkan";
  }
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isSeededLivePost(post: DummyBlogPost): boolean {
  return post.status === "PUBLISHED" && SEEDED_LIVE_SLUGS.has(post.slug);
}

/**
 * Renders Markdown safely into React elements without parsing raw HTML.
 * Supports headings (#, ##, ###), bullet lists (- / *), numbered lists (1.), and paragraphs.
 */
function renderSafeMarkdown(
  content: string,
  headingStartLevel: 2 | 3 = 2
): React.ReactNode {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let paragraphBuffer: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];

  const flushParagraph = (key: string) => {
    if (paragraphBuffer.length === 0) return;
    blocks.push(
      <p
        key={key}
        className="text-sm sm:text-base text-text-primary leading-relaxed mb-4"
      >
        {paragraphBuffer.join(" ")}
      </p>
    );
    paragraphBuffer = [];
  };

  const flushList = (key: string) => {
    if (!listType || listItems.length === 0) return;
    const Tag = listType;
    blocks.push(
      <Tag
        key={key}
        className={cn(
          "mb-4 pl-5 space-y-1.5 text-sm sm:text-base text-text-primary",
          listType === "ul" ? "list-disc" : "list-decimal"
        )}
      >
        {listItems.map((item, idx) => (
          <li key={`${key}-${idx}`} className="leading-relaxed">
            {item}
          </li>
        ))}
      </Tag>
    );
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushParagraph(`p-${idx}`);
      flushList(`l-${idx}`);
      return;
    }

    if (trimmed.startsWith("# ")) {
      flushParagraph(`p-${idx}`);
      flushList(`l-${idx}`);
      const HeadingOne = headingStartLevel === 2 ? "h2" : "h3";
      blocks.push(
        <HeadingOne
          key={`h1-${idx}`}
          className="text-xl font-bold text-text-primary mt-2 mb-3"
        >
          {trimmed.slice(2)}
        </HeadingOne>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushParagraph(`p-${idx}`);
      flushList(`l-${idx}`);
      const HeadingTwo = headingStartLevel === 2 ? "h3" : "h4";
      blocks.push(
        <HeadingTwo
          key={`h2-${idx}`}
          className="text-lg font-bold text-text-primary mt-5 mb-2.5"
        >
          {trimmed.slice(3)}
        </HeadingTwo>
      );
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushParagraph(`p-${idx}`);
      flushList(`l-${idx}`);
      const HeadingThree = headingStartLevel === 2 ? "h4" : "h5";
      blocks.push(
        <HeadingThree
          key={`h3-${idx}`}
          className="text-base font-semibold text-text-primary mt-4 mb-2"
        >
          {trimmed.slice(4)}
        </HeadingThree>
      );
      return;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      flushParagraph(`p-${idx}`);
      if (listType !== "ul") {
        flushList(`l-${idx}`);
        listType = "ul";
      }
      listItems.push(trimmed.slice(2));
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph(`p-${idx}`);
      if (listType !== "ol") {
        flushList(`l-${idx}`);
        listType = "ol";
      }
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(`l-${idx}`);
    paragraphBuffer.push(trimmed);
  });

  flushParagraph("p-end");
  flushList("l-end");

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-text-secondary italic">
        Isi artikel masih kosong. Tulis konten Markdown pada tab Tulis untuk melihat pratinjau.
      </p>
    );
  }

  return blocks;
}

// ─── Shared Subcomponents ─────────────────────────────────────────────────────

function CoverPreview({ url, alt }: { url?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const cleanUrl = url?.trim();

  if (!cleanUrl) return null;

  const hasValidPrefix =
    cleanUrl.startsWith("/") || /^https?:\/\/.+/.test(cleanUrl);

  if (!hasValidPrefix || failed) {
    return (
      <div className="aspect-video w-full rounded-btn border border-surface-border bg-surface-bg flex flex-col items-center justify-center p-4 text-center">
        <ImageIcon
          size={24}
          className="text-text-secondary mb-1.5"
          aria-hidden="true"
        />
        <p className="text-xs text-text-secondary">
          {failed
            ? "Gambar sampul gagal dimuat dari URL tersebut."
            : "Format URL sampul belum valid (awali dengan https:// atau /)."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-btn border border-surface-border bg-surface-bg">
      <img
        src={cleanUrl}
        alt={alt || "Pratinjau gambar sampul artikel"}
        width={640}
        height={360}
        onError={() => setFailed(true)}
        className="aspect-video w-full object-cover"
      />
    </div>
  );
}

function CharacterCountHint({
  current,
  min,
  max,
}: {
  current: number;
  min?: number;
  max: number;
}) {
  const outOfRange =
    current > max || (typeof min === "number" && current > 0 && current < min);

  return (
    <span
      className={cn(
        "font-mono text-xs tabular-nums",
        outOfRange ? "text-status-warning font-medium" : "text-text-secondary"
      )}
    >
      {current}/{max}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AdminBlogClient() {
  const { toast } = useToast();

  // Persistent list state initialized from dummy data
  const [posts, setPosts] = useState<DummyBlogPost[]>(DUMMY_BLOG_POSTS);

  // List filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // View state: list vs editor
  const [editorMode, setEditorMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [activeEditorTab, setActiveEditorTab] = useState<"write" | "preview">(
    "write"
  );
  const [saving, setSaving] = useState(false);

  // Modals
  const [previewPost, setPreviewPost] = useState<DummyBlogPost | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DummyBlogPost | null>(null);

  const excerptId = useId();
  const excerptErrorId = `${excerptId}-error`;
  const bodyId = useId();
  const bodyErrorId = `${bodyId}-error`;
  const metaId = useId();
  const metaErrorId = `${metaId}-error`;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitted },
  } = useForm<BlogFormValues>({
    resolver: zodResolver(blogPostSchema),
    defaultValues: {
      title: "",
      slug: "",
      excerpt: "",
      metaDescription: "",
      coverUrl: "",
      body: "",
      status: "DRAFT",
    },
  });

  const watchedTitle = watch("title");
  const watchedSlug = watch("slug");
  const watchedExcerpt = watch("excerpt");
  const watchedMeta = watch("metaDescription");
  const watchedCover = watch("coverUrl");
  const watchedBody = watch("body");
  const watchedStatus = watch("status");

  // Counts derived from real state
  const publishedCount = useMemo(
    () => posts.filter((p) => p.status === "PUBLISHED").length,
    [posts]
  );
  const draftCount = useMemo(
    () => posts.filter((p) => p.status === "DRAFT").length,
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesStatus =
        statusFilter === "ALL" || post.status === statusFilter;
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [posts, statusFilter, searchQuery]);

  // Open create editor
  const openCreateEditor = () => {
    reset({
      title: "",
      slug: "",
      excerpt: "",
      metaDescription: "",
      coverUrl: "",
      body: "",
      status: "DRAFT",
    });
    setEditingPostId(null);
    setSlugManuallyEdited(false);
    setActiveEditorTab("write");
    setEditorMode("create");
  };

  // Open edit editor
  const openEditEditor = (post: DummyBlogPost) => {
    reset({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      metaDescription: post.metaDescription,
      coverUrl: post.coverUrl ?? "",
      body: post.body,
      status: post.status,
    });
    setEditingPostId(post.id);
    // Keep existing slug locked from auto-overwrite to avoid breaking published links
    setSlugManuallyEdited(true);
    setActiveEditorTab("write");
    setEditorMode("edit");
  };

  const closeEditor = () => {
    setEditorMode("closed");
    setEditingPostId(null);
  };

  // Auto-sync slug while typing title unless user customized slug
  const titleRegister = register("title");
  const slugRegister = register("slug");

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    titleRegister.onChange(e);
    if (!slugManuallyEdited) {
      setValue("slug", slugifyTitle(e.target.value), {
        shouldValidate: isSubmitted,
      });
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSlugManuallyEdited(true);
    slugRegister.onChange(e);
  };

  const regenerateSlugFromTitle = () => {
    const generated = slugifyTitle(watchedTitle || "");
    if (!generated) {
      toast("Isi judul terlebih dahulu untuk membuat slug.", "warning");
      return;
    }
    setSlugManuallyEdited(false);
    setValue("slug", generated, { shouldValidate: true });
    toast("Slug diperbarui dari judul artikel.", "info");
  };

  // Save new or edited post
  const onSubmit = async (values: BlogFormValues) => {
    const duplicateSlug = posts.some(
      (p) => p.slug === values.slug && p.id !== editingPostId
    );
    if (duplicateSlug) {
      setError("slug", {
        type: "manual",
        message: "Slug ini sudah dipakai artikel lain. Gunakan slug berbeda.",
      });
      return;
    }

    setSaving(true);
    await new Promise((r) => setTimeout(r, 350));

    const cleanCover = values.coverUrl?.trim() || undefined;
    const nowIso = new Date().toISOString();

    if (editorMode === "edit" && editingPostId !== null) {
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== editingPostId) return p;
          const publishedAt =
            values.status === "PUBLISHED"
              ? p.publishedAt || nowIso
              : p.publishedAt;
          return {
            ...p,
            title: values.title,
            slug: values.slug,
            excerpt: values.excerpt,
            metaDescription: values.metaDescription,
            coverUrl: cleanCover,
            body: values.body,
            status: values.status,
            publishedAt,
          };
        })
      );
      toast(
        values.status === "PUBLISHED"
          ? "Artikel diperbarui dan diterbitkan."
          : "Perubahan artikel disimpan sebagai draf.",
        "success"
      );
    } else {
      const nextId =
        posts.length > 0 ? Math.max(...posts.map((p) => p.id)) + 1 : 1;
      const newPost: DummyBlogPost = {
        id: nextId,
        title: values.title,
        slug: values.slug,
        excerpt: values.excerpt,
        metaDescription: values.metaDescription,
        coverUrl: cleanCover,
        body: values.body,
        status: values.status,
        publishedAt: values.status === "PUBLISHED" ? nowIso : "",
      };
      setPosts((prev) => [newPost, ...prev]);
      toast(
        values.status === "PUBLISHED"
          ? "Artikel baru berhasil diterbitkan!"
          : "Artikel baru disimpan sebagai draf.",
        "success"
      );
    }

    setSaving(false);
    closeEditor();
  };

  // Toggle publish / unpublish directly from list
  const togglePublishStatus = (post: DummyBlogPost) => {
    const nextStatus: DummyBlogPost["status"] =
      post.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              status: nextStatus,
              publishedAt:
                nextStatus === "PUBLISHED"
                  ? p.publishedAt || new Date().toISOString()
                  : p.publishedAt,
            }
          : p
      )
    );

    toast(
      nextStatus === "PUBLISHED"
        ? `"${post.title}" kini berstatus PUBLISHED.`
        : `"${post.title}" dikembalikan ke status DRAFT.`,
      nextStatus === "PUBLISHED" ? "success" : "info"
    );
  };

  // Delete confirmation handler
  const confirmDelete = () => {
    if (!deleteTarget) return;
    const deletedTitle = deleteTarget.title;
    setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast(`Artikel "${deletedTitle}" dihapus.`, "info");
  };

  const resetFilters = () => {
    setStatusFilter("ALL");
    setSearchQuery("");
  };

  // ─── Render Editor View ─────────────────────────────────────────────────────

  if (editorMode !== "closed") {
    return (
      <div className="space-y-6">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={closeEditor}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-brand-700 cursor-pointer mb-2 min-h-[44px] sm:min-h-0"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Kembali ke Daftar Artikel
            </button>
            <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
              <FileText size={22} className="text-brand-700" aria-hidden="true" />
              {editorMode === "edit" ? "Edit Artikel Blog" : "Tulis Artikel Blog Baru"}
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Main Editor Column */}
            <div className="lg:col-span-2 min-w-0 space-y-5 rounded-card border border-surface-border bg-surface-card p-5 sm:p-6 shadow-card">
              {/* Title */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="blog-title"
                    className="text-sm font-medium text-text-primary"
                  >
                    Judul Artikel
                  </label>
                  <CharacterCountHint
                    current={(watchedTitle || "").trim().length}
                    min={10}
                    max={120}
                  />
                </div>
                <Input
                  id="blog-title"
                  placeholder="Contoh: Cara Mengecek Keaslian Kode Lisensi Sebelum Aktivasi"
                  hint="Rentang 10 sampai 120 karakter. Judul akan tampil di halaman blog dan hasil pencarian Google."
                  error={errors.title?.message}
                  {...titleRegister}
                  onChange={handleTitleChange}
                />
              </div>

              {/* Slug */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="blog-slug"
                    className="text-sm font-medium text-text-primary"
                  >
                    Slug URL
                  </label>
                  <button
                    type="button"
                    onClick={regenerateSlugFromTitle}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline cursor-pointer py-1"
                  >
                    <RotateCcw size={12} aria-hidden="true" />
                    Buat ulang dari judul
                  </button>
                </div>
                <Input
                  id="blog-slug"
                  placeholder="cara-mengecek-keaslian-kode-lisensi"
                  className="font-mono text-xs sm:text-sm"
                  hint={`URL publik: /blog/${watchedSlug || "slug-artikel"}`}
                  error={errors.slug?.message}
                  {...slugRegister}
                  onChange={handleSlugChange}
                />
              </div>

              {/* Excerpt */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={excerptId}
                    className="text-sm font-medium text-text-primary"
                  >
                    Ringkasan (Excerpt)
                  </label>
                  <CharacterCountHint
                    current={(watchedExcerpt || "").trim().length}
                    min={20}
                    max={255}
                  />
                </div>
                <textarea
                  id={excerptId}
                  rows={2}
                  aria-invalid={!!errors.excerpt}
                  aria-describedby={errors.excerpt ? excerptErrorId : undefined}
                  placeholder="Ringkasan singkat isi artikel yang muncul pada kartu daftar blog..."
                  className={cn(
                    "w-full rounded-input border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary/60 transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-1",
                    errors.excerpt
                      ? "border-status-error focus-visible:ring-status-error"
                      : "border-surface-border hover:border-brand-400"
                  )}
                  {...register("excerpt")}
                />
                {errors.excerpt && (
                  <p
                    id={excerptErrorId}
                    role="alert"
                    className="text-xs text-status-error"
                  >
                    {errors.excerpt.message}
                  </p>
                )}
              </div>

              {/* Markdown Body with Safe Preview Tabs */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={bodyId}
                    className="text-sm font-medium text-text-primary"
                  >
                    Isi Artikel (Markdown)
                  </label>

                  <div
                    role="tablist"
                    aria-label="Mode editor artikel"
                    className="inline-flex rounded-btn border border-surface-border bg-surface-bg p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeEditorTab === "write"}
                      onClick={() => setActiveEditorTab("write")}
                      className={cn(
                        "px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer",
                        activeEditorTab === "write"
                          ? "bg-surface-card text-brand-700 shadow-card"
                          : "text-text-secondary hover:text-text-primary"
                      )}
                    >
                      Tulis Markdown
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeEditorTab === "preview"}
                      onClick={() => setActiveEditorTab("preview")}
                      className={cn(
                        "px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer",
                        activeEditorTab === "preview"
                          ? "bg-surface-card text-brand-700 shadow-card"
                          : "text-text-secondary hover:text-text-primary"
                      )}
                    >
                      Pratinjau Aman
                    </button>
                  </div>
                </div>

                {activeEditorTab === "write" ? (
                  <>
                    <textarea
                      id={bodyId}
                      rows={12}
                      aria-invalid={!!errors.body}
                      aria-describedby={errors.body ? bodyErrorId : undefined}
                      placeholder={`# Judul Bagian Utama\n\nTulis paragraf pembuka di sini...\n\n## Subjudul Pertama\n\n- Poin pertama\n- Poin kedua`}
                      className={cn(
                        "w-full rounded-input border bg-surface-card p-3.5 text-sm font-mono text-text-primary leading-relaxed placeholder:text-text-secondary/60 transition-colors",
                        "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-1",
                        errors.body
                          ? "border-status-error focus-visible:ring-status-error"
                          : "border-surface-border hover:border-brand-400"
                      )}
                      {...register("body")}
                    />
                    <p className="text-xs text-text-secondary">
                      Mendukung Markdown aman: heading (#, ##, ###), daftar peluru (-), dan daftar bernomor (1.). Tag HTML mentah ditampilkan sebagai teks biasa.
                    </p>
                  </>
                ) : (
                  <div className="min-h-[260px] rounded-input border border-surface-border bg-surface-bg/50 p-4 sm:p-5">
                    {renderSafeMarkdown(watchedBody || "")}
                  </div>
                )}

                {errors.body && (
                  <p
                    id={bodyErrorId}
                    role="alert"
                    className="text-xs text-status-error"
                  >
                    {errors.body.message}
                  </p>
                )}
              </div>
            </div>

            {/* Sidebar Column: Publication, SEO Meta, Cover */}
            <div className="min-w-0 space-y-5">
              {/* Publish Box */}
              <section
                aria-labelledby="publish-settings-heading"
                className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card space-y-4"
              >
                <h2
                  id="publish-settings-heading"
                  className="text-base font-bold text-text-primary border-b border-surface-border pb-2.5"
                >
                  Status Penerbitan
                </h2>

                <Select
                  label="Status Artikel"
                  options={STATUS_OPTIONS}
                  error={errors.status?.message}
                  hint="Hanya artikel berstatus Published yang tampil publik dan masuk sitemap."
                  {...register("status")}
                />

                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    fullWidth
                    loading={saving}
                  >
                    {watchedStatus === "PUBLISHED"
                      ? editorMode === "edit"
                        ? "Simpan & Terbitkan"
                        : "Terbitkan Artikel"
                      : "Simpan sebagai Draf"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    fullWidth
                    onClick={closeEditor}
                    disabled={saving}
                  >
                    Batal
                  </Button>
                </div>
              </section>

              {/* SEO Metadata Box */}
              <section
                aria-labelledby="seo-settings-heading"
                className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card space-y-4"
              >
                <h2
                  id="seo-settings-heading"
                  className="text-base font-bold text-text-primary border-b border-surface-border pb-2.5"
                >
                  Metadata SEO
                </h2>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={metaId}
                      className="text-sm font-medium text-text-primary"
                    >
                      Meta Deskripsi
                    </label>
                    <CharacterCountHint
                      current={(watchedMeta || "").trim().length}
                      min={50}
                      max={160}
                    />
                  </div>
                  <textarea
                    id={metaId}
                    rows={3}
                    aria-invalid={!!errors.metaDescription}
                    aria-describedby={
                      errors.metaDescription ? metaErrorId : undefined
                    }
                    placeholder="Deskripsi 50 sampai 160 karakter untuk cuplikan hasil pencarian Google..."
                    className={cn(
                      "w-full rounded-input border bg-surface-card p-3 text-sm text-text-primary placeholder:text-text-secondary/60 transition-colors",
                      "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-1",
                      errors.metaDescription
                        ? "border-status-error focus-visible:ring-status-error"
                        : "border-surface-border hover:border-brand-400"
                    )}
                    {...register("metaDescription")}
                  />
                  {errors.metaDescription && (
                    <p
                      id={metaErrorId}
                      role="alert"
                      className="text-xs text-status-error"
                    >
                      {errors.metaDescription.message}
                    </p>
                  )}
                </div>

                {/* Live SERP Preview */}
                <div className="rounded-btn border border-surface-border bg-surface-bg p-3 space-y-1">
                  <span className="text-[11px] font-medium text-text-secondary block">
                    Pratinjau di Mesin Pencari
                  </span>
                  <p className="text-xs font-mono text-brand-700 truncate">
                    lootgim.id/blog/{watchedSlug || "slug-artikel"}
                  </p>
                  <p className="text-sm font-semibold text-text-primary line-clamp-1">
                    {watchedTitle?.trim() || "Judul artikel akan tampil di sini"}
                  </p>
                  <p className="text-xs text-text-secondary line-clamp-2 leading-snug">
                    {watchedMeta?.trim() ||
                      watchedExcerpt?.trim() ||
                      "Meta deskripsi 50 sampai 160 karakter membantu pembaca memahami isi panduan."}
                  </p>
                </div>
              </section>

              {/* Cover URL Box */}
              <section
                aria-labelledby="cover-settings-heading"
                className="rounded-card border border-surface-border bg-surface-card p-5 shadow-card space-y-3"
              >
                <h2
                  id="cover-settings-heading"
                  className="text-base font-bold text-text-primary border-b border-surface-border pb-2.5"
                >
                  Gambar Sampul
                </h2>

                <Input
                  label="URL Gambar Sampul (Opsional)"
                  placeholder="https://... atau /images/blog-sampul.jpg"
                  error={errors.coverUrl?.message}
                  {...register("coverUrl")}
                />

                {watchedCover?.trim() && (
                  <CoverPreview
                    key={watchedCover}
                    url={watchedCover}
                    alt={watchedTitle || "Sampul artikel"}
                  />
                )}
              </section>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ─── Render List View ───────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Manajemen Blog & Artikel SEO
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Tulis panduan produk digital, kelola status terbit, dan lengkapi metadata SEO artikel.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={openCreateEditor}
          className="w-fit shrink-0"
        >
          <Plus size={16} aria-hidden="true" />
          Tulis Artikel Baru
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-card border border-surface-border bg-surface-card p-3.5 shadow-card">
        {/* Status Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter status artikel"
        >
          {[
            { key: "ALL" as const, label: `Semua (${posts.length})` },
            { key: "PUBLISHED" as const, label: `Terbit (${publishedCount})` },
            { key: "DRAFT" as const, label: `Draf (${draftCount})` },
          ].map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(tab.key)}
                className={cn(
                  "min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-btn text-xs font-medium transition-colors cursor-pointer",
                  "focus-visible:outline-2 focus-visible:outline-brand-700",
                  active
                    ? "bg-brand-700 text-white"
                    : "bg-surface-bg text-text-secondary hover:text-text-primary border border-surface-border"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <label htmlFor="search-blog-input" className="sr-only">
            Cari judul atau slug artikel
          </label>
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
          <input
            id="search-blog-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul atau slug artikel..."
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-input border border-surface-border bg-surface-bg pl-9 pr-9 py-1.5 text-sm text-text-primary placeholder:text-text-secondary/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Content Area: Empty State vs Table (md+) + Cards (<md) */}
      {posts.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card shadow-card">
          <EmptyState
            title="Belum ada artikel blog"
            description="Mulai tulis artikel panduan atau edukasi pertama agar calon pembeli menemukan LootGim lewat mesin pencari."
            action={{
              label: "Tulis Artikel Pertama",
              onClick: openCreateEditor,
            }}
          />
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-card border border-surface-border bg-surface-card shadow-card">
          <EmptyState
            variant="search"
            title="Tidak ada artikel yang cocok"
            description="Ubah kata kunci pencarian atau pilih filter status artikel lainnya."
            action={{
              label: "Reset Filter",
              onClick: resetFilters,
            }}
          />
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards (< md) */}
          <div className="md:hidden space-y-3">
            {filteredPosts.map((post) => {
              const isPublished = post.status === "PUBLISHED";
              const canOpenPublic = isSeededLivePost(post);

              return (
                <article
                  key={post.id}
                  className="rounded-card border border-surface-border bg-surface-card p-4 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant={isPublished ? "success" : "warning"}>
                      {post.status}
                    </Badge>
                    <span className="text-xs text-text-secondary">
                      {isPublished
                        ? formatBlogDate(post.publishedAt)
                        : "Belum diterbitkan"}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-text-primary leading-snug">
                      {post.title}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-brand-700 break-all">
                      /blog/{post.slug}
                    </p>
                    <p className="mt-2 text-xs text-text-secondary line-clamp-2 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-surface-border flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant={isPublished ? "secondary" : "primary"}
                      size="md"
                      onClick={() => togglePublishStatus(post)}
                    >
                      <Globe size={14} aria-hidden="true" />
                      {isPublished ? "Jadikan Draf" : "Terbitkan"}
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => openEditEditor(post)}
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="md"
                      onClick={() => setPreviewPost(post)}
                    >
                      <Eye size={14} aria-hidden="true" />
                      Pratinjau
                    </Button>

                    {canOpenPublic && (
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-btn border border-surface-border text-sm font-medium text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        Buka Publik
                      </Link>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="md"
                      onClick={() => setDeleteTarget(post)}
                      className="text-status-error hover:bg-red-50"
                      aria-label={`Hapus artikel ${post.title}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Hapus
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block rounded-card border border-surface-border bg-surface-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-bg/60 text-xs font-semibold text-text-secondary">
                    <th className="py-3 px-4">Artikel & Slug</th>
                    <th className="py-3 px-4">Meta Deskripsi SEO</th>
                    <th className="py-3 px-4 text-center">Status & Tanggal</th>
                    <th className="py-3 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {filteredPosts.map((post) => {
                    const isPublished = post.status === "PUBLISHED";
                    const canOpenPublic = isSeededLivePost(post);

                    return (
                      <tr
                        key={post.id}
                        className="hover:bg-surface-bg/40 transition-colors"
                      >
                        {/* Title & Slug */}
                        <td className="py-4 px-4 max-w-sm">
                          <span className="font-semibold text-text-primary block leading-snug">
                            {post.title}
                          </span>
                          <span className="mt-1 inline-block font-mono text-xs text-brand-700 break-all">
                            /blog/{post.slug}
                          </span>
                          <p className="mt-1 text-xs text-text-secondary line-clamp-2">
                            {post.excerpt}
                          </p>
                        </td>

                        {/* Meta SEO */}
                        <td className="py-4 px-4 max-w-xs">
                          <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                            {post.metaDescription}
                          </p>
                          <span className="mt-1 inline-block font-mono text-[11px] text-text-secondary">
                            {post.metaDescription.length}/160 karakter
                          </span>
                        </td>

                        {/* Status & Date */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <Badge variant={isPublished ? "success" : "warning"}>
                            {post.status}
                          </Badge>
                          <span className="mt-1.5 block text-xs text-text-secondary">
                            {isPublished
                              ? formatBlogDate(post.publishedAt)
                              : "Belum diterbitkan"}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant={isPublished ? "secondary" : "primary"}
                              size="sm"
                              onClick={() => togglePublishStatus(post)}
                            >
                              <Globe size={13} aria-hidden="true" />
                              {isPublished ? "Jadikan Draf" : "Terbitkan"}
                            </Button>

                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => openEditEditor(post)}
                            >
                              <Edit3 size={13} aria-hidden="true" />
                              Edit
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setPreviewPost(post)}
                            >
                              <Eye size={13} aria-hidden="true" />
                              Pratinjau
                            </Button>

                            {canOpenPublic && (
                              <Link
                                href={`/blog/${post.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-btn border border-surface-border text-xs font-medium text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-700"
                              >
                                <ExternalLink size={13} aria-hidden="true" />
                                Publik
                              </Link>
                            )}

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(post)}
                              className="text-status-error hover:bg-red-50"
                              aria-label={`Hapus ${post.title}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Safe Preview Modal */}
      {previewPost && (
        <Modal
          open={!!previewPost}
          onClose={() => setPreviewPost(null)}
          title="Pratinjau Artikel Blog"
          description={`Status: ${previewPost.status} | /blog/${previewPost.slug}`}
          size="lg"
          footer={
            <>
              {isSeededLivePost(previewPost) && (
                <Link
                  href={`/blog/${previewPost.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-btn border border-brand-700 text-sm font-medium text-brand-700 hover:bg-brand-50 transition-colors cursor-pointer"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  Buka Halaman Publik
                </Link>
              )}
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  const target = previewPost;
                  setPreviewPost(null);
                  openEditEditor(target);
                }}
              >
                <Edit3 size={14} aria-hidden="true" />
                Edit Artikel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => setPreviewPost(null)}
              >
                Tutup
              </Button>
            </>
          }
        >
          <div className="space-y-4 max-h-[60dvh] overflow-y-auto pr-1">
            {!isSeededLivePost(previewPost) && (
              <p className="rounded-btn border border-surface-border bg-surface-bg px-3 py-2 text-xs text-text-secondary">
                Pratinjau lokal: artikel baru atau draf hanya tersimpan di sesi browser sebelum API backend dihubungkan.
              </p>
            )}

            {previewPost.coverUrl && (
              <CoverPreview
                url={previewPost.coverUrl}
                alt={previewPost.title}
              />
            )}

            <div className="space-y-2 border-b border-surface-border pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                <Badge
                  variant={
                    previewPost.status === "PUBLISHED" ? "success" : "warning"
                  }
                >
                  {previewPost.status}
                </Badge>
                <span>
                  {previewPost.status === "PUBLISHED"
                    ? formatBlogDate(previewPost.publishedAt)
                    : "Belum diterbitkan"}
                </span>
              </div>
              <h3 className="text-xl font-bold text-text-primary leading-snug">
                {previewPost.title}
              </h3>
              <p className="text-sm text-text-secondary">
                {previewPost.excerpt}
              </p>
            </div>

            <div className="pt-1">{renderSafeMarkdown(previewPost.body, 3)}</div>

            <div className="rounded-btn border border-surface-border bg-surface-bg p-3 space-y-1">
              <span className="text-[11px] font-semibold text-text-secondary block">
                Meta Deskripsi SEO
              </span>
              <p className="text-xs text-text-primary">
                {previewPost.metaDescription}
              </p>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <Modal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title="Hapus Artikel?"
          size="sm"
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setDeleteTarget(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                onClick={confirmDelete}
              >
                Ya, Hapus Artikel
              </Button>
            </>
          }
        >
          <p className="text-sm text-text-secondary leading-relaxed">
            Artikel{" "}
            <strong className="text-text-primary">{deleteTarget.title}</strong>{" "}
            akan dihapus dari daftar admin. Tindakan ini tidak dapat dibatalkan di sesi ini.
          </p>
        </Modal>
      )}
    </div>
  );
}
