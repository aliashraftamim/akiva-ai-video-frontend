"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Upload } from "lucide-react";
import { clearSession } from "@/app/admin/actions";
import { MarkdownView } from "@/components/markdown-view";
import { adminInputClass, primaryButtonClass, secondaryButtonClass } from "@/components/admin/styles";
import { api, isApiError, type Article, type ArticleInput } from "@/lib/api";
import { boxUrlError } from "@/lib/box-validation";
import { cn } from "@/lib/utils";

// Same limits as the API (backend article.dto.ts).
export const ARTICLE_TITLE_MAX = 200;
export const ARTICLE_EXCERPT_MAX = 500;
export const ARTICLE_CONTENT_MAX = 200_000;
/** Largest .md file the editor reads; anything bigger cannot fit the content limit anyway. */
export const ARTICLE_FILE_MAX_BYTES = 1024 * 1024;
const ARTICLE_FILE_PATTERN = /\.(md|markdown|txt)$/i;

/** Preview of the slug the API derives from a title (backend core/lib/slug.ts). */
export function slugify(title: string) {
  return (
    title
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .replace(/-+$/, "") || "article"
  );
}

type Field = "title" | "content" | "excerpt" | "sourceUrl";
export type ArticleErrors = Partial<Record<Field | "form", string>>;

export function validateArticle(title: string, content: string, sourceUrl: string, excerpt = ""): ArticleErrors {
  const errors: ArticleErrors = {};
  if (!title.trim()) errors.title = "Enter a title.";
  else if (title.trim().length > ARTICLE_TITLE_MAX) errors.title = `Keep the title under ${ARTICLE_TITLE_MAX} characters.`;
  if (!content.trim()) errors.content = "Write or paste the article text.";
  else if (content.trim().length > ARTICLE_CONTENT_MAX) errors.content = "The article is too long.";
  if (excerpt.trim().length > ARTICLE_EXCERPT_MAX) errors.excerpt = `Keep the excerpt under ${ARTICLE_EXCERPT_MAX} characters.`;
  if (sourceUrl.trim()) {
    const urlError = boxUrlError(sourceUrl);
    if (urlError) errors.sourceUrl = urlError;
  }
  return errors;
}

/** Field or form message for a failed save. */
export function describeSaveFailure(error: unknown): ArticleErrors {
  if (!isApiError(error)) return { form: "Something went wrong. Try again." };
  if (error.status === 0) return { form: error.message };
  if (error.isNotFound) return { form: "This article no longer exists. It may have been deleted." };
  if (error.isRateLimited) return { form: "Too many requests right now. Wait a moment and try again." };
  if (error.status === 413) return { form: "The article is too large to save." };
  if (error.status === 400) {
    const fields: ArticleErrors = {};
    for (const field of ["title", "content", "excerpt", "sourceUrl"] as const) {
      const message = error.fieldErrors[field]?.[0];
      if (message) fields[field] = message;
    }
    return Object.keys(fields).length > 0
      ? fields
      : { form: "The article was not accepted. Check the fields and try again." };
  }
  return { form: "The server could not save the article. Try again in a moment." };
}

/** Title suggested by an uploaded file's name: `my-first_post.md` → `my first post`. */
export function titleFromFileName(name: string) {
  return name.replace(ARTICLE_FILE_PATTERN, "").replace(/[-_]+/g, " ").trim();
}

export function ArticleEditor({ article }: { article?: Article }) {
  const ids = useId();
  const router = useRouter();
  const pathname = usePathname();
  const [title, setTitle] = useState(article?.title ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [sourceUrl, setSourceUrl] = useState(article?.sourceUrl ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [published, setPublished] = useState(!!article?.publishedAt);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<ArticleErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // The API keeps a slug once it is set; a new one comes from the title (plus a suffix if taken).
  const slug = article?.slug ?? (title.trim() ? slugify(title) : "");

  async function loadFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ""; // choosing the same file again still fires onChange
    if (!file) return;
    if (!ARTICLE_FILE_PATTERN.test(file.name)) {
      setErrors((current) => ({ ...current, content: "Choose a .md, .markdown or .txt file." }));
      return;
    }
    if (file.size > ARTICLE_FILE_MAX_BYTES) {
      setErrors((current) => ({ ...current, content: "That file is too large. Keep it under 1 MB." }));
      return;
    }
    try {
      setContent(await file.text());
      setErrors((current) => ({ ...current, content: undefined }));
      if (!title.trim()) setTitle(titleFromFileName(file.name));
    } catch {
      setErrors((current) => ({ ...current, content: "The file could not be read." }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || saved) return;
    const nextErrors = validateArticle(title, content, sourceUrl, excerpt);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input: ArticleInput = {
      title: title.trim(),
      content,
      excerpt: excerpt.trim(),
      sourceUrl: sourceUrl.trim(),
      published,
    };
    setSaving(true);
    try {
      if (article) await api.admin.updateArticle(article.id, input);
      else await api.admin.createArticle(input);
    } catch (failure) {
      setSaving(false);
      if (isApiError(failure) && failure.isUnauthorized) {
        await clearSession(pathname);
        return;
      }
      setErrors(describeSaveFailure(failure));
      return;
    }
    setSaving(false);
    setSaved(true);
    router.push("/admin/articles");
    router.refresh();
  }

  const busy = saving || saved;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <form onSubmit={handleSubmit} noValidate aria-busy={saving || undefined}>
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
            <button type="submit" disabled={busy} className={cn(primaryButtonClass, "disabled:opacity-60")}>
              {saved ? "Saved" : saving ? "Saving…" : published ? "Save and publish" : "Save draft"}
            </button>
          </div>
        </div>

        {errors.form && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {errors.form}
          </p>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6">
            <div>
              <label htmlFor={`${ids}-title`} className="mb-2 block text-[15px] font-semibold">
                Title
              </label>
              <input
                id={`${ids}-title`}
                value={title}
                maxLength={ARTICLE_TITLE_MAX}
                onChange={(event) => setTitle(event.target.value)}
                aria-invalid={errors.title ? true : undefined}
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
                  <label
                    className={cn(
                      secondaryButtonClass,
                      "h-8 cursor-pointer px-3 text-[13px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
                    )}
                  >
                    <Upload className="size-3.5" aria-hidden="true" />
                    Upload .md
                    <input
                      type="file"
                      accept=".md,.markdown,.txt,text/markdown,text/plain"
                      onChange={(event) => loadFile(event.currentTarget)}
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
                  aria-invalid={errors.content ? true : undefined}
                  aria-describedby={errors.content ? `${ids}-content-error` : undefined}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder={
                    "Paste or write the article.\n\n## A heading\n\nA paragraph with **bold** text and a [link](https://example.com)."
                  }
                  className={cn(
                    "min-h-105 w-full resize-y rounded-xl border border-neutral-300 bg-background p-4 font-mono text-sm leading-relaxed outline-none focus:border-brand focus:ring-3 focus:ring-brand/15 aria-invalid:border-destructive dark:border-input",
                    tab === "preview" && "hidden lg:block",
                  )}
                />
                <div
                  role="region"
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
                maxLength={ARTICLE_EXCERPT_MAX}
                aria-invalid={errors.excerpt ? true : undefined}
                aria-describedby={`${ids}-excerpt-hint${errors.excerpt ? ` ${ids}-excerpt-error` : ""}`}
                className="w-full resize-y rounded-xl border border-neutral-300 bg-background p-3 text-[15px] outline-none focus:border-brand focus:ring-3 focus:ring-brand/15 aria-invalid:border-destructive dark:border-input"
              />
              <p id={`${ids}-excerpt-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
                Shown in the article list. Optional.
              </p>
              <FieldError id={`${ids}-excerpt-error`} message={errors.excerpt} />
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
                aria-invalid={errors.sourceUrl ? true : undefined}
                aria-describedby={`${ids}-source-hint${errors.sourceUrl ? ` ${ids}-source-error` : ""}`}
                className={adminInputClass}
              />
              <p id={`${ids}-source-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
                For articles curated from elsewhere. Optional.
              </p>
              <FieldError id={`${ids}-source-error`} message={errors.sourceUrl} />
            </div>
          </aside>
        </div>
      </form>
    </main>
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
