"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { clearSession } from "@/app/admin/actions";
import { StatusBadge } from "@/components/admin/page-header";
import { secondaryButtonClass } from "@/components/admin/styles";
import { api, isApiError, type Article } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Message for a failed publish toggle or delete. */
export function articleActionError(error: unknown, article: Pick<Article, "title">): string {
  if (!isApiError(error)) return "Something went wrong. Try again.";
  if (error.status === 0) return error.message;
  if (error.isNotFound) return `${article.title} no longer exists. The list has been refreshed.`;
  if (error.isRateLimited) return "Too many requests right now. Wait a moment and try again.";
  return "The server could not save the change. Try again in a moment.";
}

export function ArticleList({ articles: initialArticles }: { articles: Article[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startRefresh] = useTransition();

  // Local copy so an action shows at once; a new list from the server replaces it.
  const [articles, setArticles] = useState(initialArticles);
  const [shownArticles, setShownArticles] = useState(initialArticles);
  if (initialArticles !== shownArticles) {
    setShownArticles(initialArticles);
    setArticles(initialArticles);
  }

  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState("");

  async function run(article: Article, action: () => Promise<void>) {
    setBusyId(article.id);
    setError("");
    try {
      await action();
      startRefresh(() => router.refresh());
    } catch (failure) {
      if (isApiError(failure) && failure.isUnauthorized) {
        await clearSession(pathname);
        return;
      }
      setError(articleActionError(failure, article));
      if (isApiError(failure) && failure.isNotFound) startRefresh(() => router.refresh());
    } finally {
      setBusyId(null);
    }
  }

  function togglePublished(article: Article) {
    const published = !article.publishedAt;
    return run(article, async () => {
      const updated = await api.admin.updateArticle(article.id, { published });
      setArticles((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setAnnouncement(`${article.title} ${published ? "published" : "moved to drafts"}.`);
    });
  }

  function remove(article: Article) {
    return run(article, async () => {
      await api.admin.deleteArticle(article.id);
      setArticles((current) => current.filter((item) => item.id !== article.id));
      setConfirmId(null);
      setAnnouncement(`${article.title} deleted.`);
    });
  }

  return (
    <div className="mt-8">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border bg-card">
        {articles.length === 0 ? (
          <p className="px-6 py-16 text-center text-muted-foreground">No articles yet. Create the first one.</p>
        ) : (
          <ul className="divide-y">
            {articles.map((article) => {
              const busy = busyId === article.id;
              return (
                <li
                  key={article.id}
                  aria-busy={busy || undefined}
                  className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5"
                >
                  <div className="min-w-0 flex-[1_1_280px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/articles/${article.id}`} className="font-semibold hover:text-brand">
                        {article.title}
                      </Link>
                      <StatusBadge status={article.publishedAt ? "PUBLISHED" : "DRAFT"} />
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {article.publishedAt ? `Published ${formatDate(article.publishedAt)}` : "Not published"}
                      {` · /articles/${article.slug}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {busy && <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
                    {confirmId === article.id ? (
                      <>
                        <span className="text-sm">Delete this article?</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => remove(article)}
                          className="inline-flex h-10 items-center rounded-xl bg-destructive px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmId(null)}
                          className={secondaryButtonClass}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <label className="flex cursor-pointer items-center gap-2 text-sm has-disabled:cursor-default has-disabled:opacity-60">
                          <input
                            type="checkbox"
                            role="switch"
                            checked={!!article.publishedAt}
                            disabled={busy}
                            onChange={() => togglePublished(article)}
                            aria-label={`Published: ${article.title}`}
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className="relative h-6 w-10 rounded-full bg-neutral-300 transition-colors peer-checked:bg-green-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 dark:bg-white/20"
                          />
                          Published
                        </label>
                        <Link
                          href={`/admin/articles/${article.id}`}
                          aria-label={`Edit ${article.title}`}
                          className={cn(secondaryButtonClass, "w-10 px-0")}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmId(article.id)}
                          aria-label={`Delete ${article.title}`}
                          className={cn(secondaryButtonClass, "w-10 px-0 text-destructive disabled:opacity-60")}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
