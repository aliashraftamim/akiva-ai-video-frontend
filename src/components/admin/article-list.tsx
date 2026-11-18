"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/admin/page-header";
import { secondaryButtonClass } from "@/components/admin/styles";
import type { AdminArticle } from "@/lib/mock-admin";
import { formatDate } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export function ArticleList({ initialArticles }: { initialArticles: AdminArticle[] }) {
  const [articles, setArticles] = useState(initialArticles);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  // TODO(T17): replace local updates with PATCH/DELETE /api/admin/articles/:id (T9).
  function togglePublished(article: AdminArticle) {
    const publishedAt = article.publishedAt ? null : new Date().toISOString().slice(0, 10);
    setArticles((current) => current.map((item) => (item.id === article.id ? { ...item, publishedAt } : item)));
    setAnnouncement(`${article.title} ${publishedAt ? "published" : "moved to drafts"}.`);
  }

  function remove(article: AdminArticle) {
    setArticles((current) => current.filter((item) => item.id !== article.id));
    setConfirmId(null);
    setAnnouncement(`${article.title} deleted.`);
  }

  return (
    <div className="mt-8 overflow-hidden rounded-2xl border bg-card">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {articles.length === 0 ? (
        <p className="px-6 py-16 text-center text-muted-foreground">No articles yet. Create the first one.</p>
      ) : (
        <ul className="divide-y">
          {articles.map((article) => (
            <li key={article.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-[1_1_280px]">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/articles/${article.id}`} className="font-semibold hover:text-brand">
                    {article.title}
                  </Link>
                  <StatusBadge status={article.publishedAt ? "PUBLISHED" : "DRAFT"} />
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {article.publishedAt ? `Published ${formatDate(article.publishedAt)}` : "Not published"} · /articles/
                  {article.slug}
                </p>
              </div>

              {confirmId === article.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm">Delete this article?</span>
                  <button
                    type="button"
                    onClick={() => remove(article)}
                    className="inline-flex h-10 items-center rounded-xl bg-destructive px-4 text-sm font-semibold text-white hover:opacity-90"
                  >
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirmId(null)} className={secondaryButtonClass}>
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={!!article.publishedAt}
                      onChange={() => togglePublished(article)}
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
                    onClick={() => setConfirmId(article.id)}
                    aria-label={`Delete ${article.title}`}
                    className={cn(secondaryButtonClass, "w-10 px-0 text-destructive")}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
