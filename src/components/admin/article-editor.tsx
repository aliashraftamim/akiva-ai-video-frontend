"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Upload } from "lucide-react";
import { MarkdownView } from "@/components/markdown-view";
import { adminInputClass, primaryButtonClass, secondaryButtonClass } from "@/components/admin/styles";
import type { AdminArticle } from "@/lib/mock-admin";
import { cn } from "@/lib/utils";

export function slugify(title: string) {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 80);
}

type Errors = Partial<Record<"title" | "content" | "sourceUrl", string>>;

export function validateArticle(title: string, content: string, sourceUrl: string): Errors {
  const errors: Errors = {};
  if (!title.trim()) errors.title = "Enter a title.";
  if (!content.trim()) errors.content = "Write or paste the article text.";
  if (sourceUrl.trim()) {
    try {
      const parsed = new URL(sourceUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch {
      errors.sourceUrl = "Enter a full link starting with https://";
    }
  }
  return errors;
}

export function ArticleEditor({ article }: { article?: AdminArticle }) {
  const ids = useId();
  const router = useRouter();
  const [title, setTitle] = useState(article?.title ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [sourceUrl, setSourceUrl] = useState(article?.sourceUrl ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [published, setPublished] = useState(!!article?.publishedAt);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);

  const slug = article?.slug ?? slugify(title);

  async function loadFile(file: File | undefined) {
    if (!file) return;
    setContent(await file.text());
    if (!title) setTitle(file.name.replace(/\.(md|markdown|txt)$/i, "").replace(/[-_]+/g, " "));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateArticle(title, content, sourceUrl);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    // TODO(T17): POST /api/admin/articles or PATCH /api/admin/articles/:id (T9).
    setSaved(true);
    router.push("/admin/articles");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <Link
        href="/admin/articles"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All articles
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          {article ? "Edit article" : "New article"}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              role="switch"
              checked={published}
              onChange={(event) => setPublished(event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-6 w-10 rounded-full bg-neutral-300 transition-colors peer-checked:bg-green-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 dark:bg-white/20"
            />
            Published
          </label>
          <button type="submit" disabled={saved} className={primaryButtonClass}>
            {saved ? "Saved" : published ? "Save and publish" : "Save draft"}
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6">
          <div>
            <label htmlFor={`${ids}-title`} className="mb-2 block text-[15px] font-semibold">
              Title
            </label>
            <input
              id={`${ids}-title`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={!!errors.title}
              aria-describedby={`${ids}-slug${errors.title ? ` ${ids}-title-error` : ""}`}
              className={cn(adminInputClass, "h-12 text-lg font-semibold")}
            />
            <p id={`${ids}-slug`} className="mt-1.5 text-[13px] text-muted-foreground">
              URL: /articles/{slug || "…"}
            </p>
            <FieldError id={`${ids}-title-error`} message={errors.title} />
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <span id={`${ids}-content-label`} className="text-[15px] font-semibold">
                Content <span className="font-normal text-muted-foreground">(Markdown)</span>
              </span>
              <div className="flex items-center gap-2">
                <label className={cn(secondaryButtonClass, "h-8 cursor-pointer px-3 text-[13px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand")}>
                  <Upload className="size-3.5" aria-hidden="true" />
                  Upload .md
                  <input
                    type="file"
                    accept=".md,.markdown,.txt,text/markdown,text/plain"
                    onChange={(event) => loadFile(event.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
                <div role="tablist" aria-label="Editor mode" className="flex rounded-lg border p-0.5 lg:hidden">
                  {(["write", "preview"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      role="tab"
                      aria-selected={tab === mode}
                      onClick={() => setTab(mode)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-[13px] font-medium capitalize text-muted-foreground",
                        tab === mode && "bg-muted text-foreground",
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <textarea
                aria-labelledby={`${ids}-content-label`}
                aria-invalid={!!errors.content}
                aria-describedby={errors.content ? `${ids}-content-error` : undefined}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={"Paste or write the article.\n\n## A heading\n\nA paragraph with **bold** text and a [link](https://example.com)."}
                className={cn(
                  "min-h-105 w-full resize-y rounded-xl border border-neutral-300 bg-background p-4 font-mono text-sm leading-relaxed outline-none focus:border-brand focus:ring-3 focus:ring-brand/15 aria-invalid:border-destructive dark:border-input",
                  tab === "preview" && "hidden lg:block",
                )}
              />
              <div
                aria-label="Preview"
                className={cn(
                  "min-h-105 overflow-auto rounded-xl border bg-neutral-50 p-5 dark:bg-white/5",
                  tab === "write" && "hidden lg:block",
                )}
              >
                {content.trim() ? (
                  <MarkdownView source={content} className="text-[15px]" />
                ) : (
                  <p className="text-sm text-muted-foreground">The preview appears here.</p>
                )}
              </div>
            </div>
            <FieldError id={`${ids}-content-error`} message={errors.content} />
          </div>
        </div>

        <aside className="flex flex-col gap-5 self-start rounded-2xl border bg-card p-5 sm:p-6">
          <div>
            <label htmlFor={`${ids}-excerpt`} className="mb-2 block text-[15px] font-semibold">
              Excerpt
            </label>
            <textarea
              id={`${ids}-excerpt`}
              value={excerpt}
              onChange={(event) => setExcerpt(event.target.value)}
              rows={4}
              maxLength={300}
              className="w-full resize-y rounded-xl border border-neutral-300 bg-background p-3 text-[15px] outline-none focus:border-brand focus:ring-3 focus:ring-brand/15 dark:border-input"
            />
            <p className="mt-1.5 text-[13px] text-muted-foreground">Shown in the article list. Optional.</p>
          </div>
          <div>
            <label htmlFor={`${ids}-source`} className="mb-2 block text-[15px] font-semibold">
              Source URL
            </label>
            <input
              id={`${ids}-source`}
              type="url"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://"
              aria-invalid={!!errors.sourceUrl}
              aria-describedby={errors.sourceUrl ? `${ids}-source-error` : undefined}
              className={adminInputClass}
            />
            <p className="mt-1.5 text-[13px] text-muted-foreground">For articles curated from elsewhere. Optional.</p>
            <FieldError id={`${ids}-source-error`} message={errors.sourceUrl} />
          </div>
        </aside>
      </div>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-[13px] text-destructive">
      <AlertCircle className="size-3.5" aria-hidden="true" />
      {message}
    </p>
  );
}
