import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ArticleSummary, Paged } from "@/lib/api";
import { formatCount, formatDate } from "@/lib/format";

/** Articles per page of `/articles`. */
export const ARTICLES_PAGE_SIZE = 10;

/** `/articles` URL for a page; page 1 is left out of the URL. */
export function articlesHref(page: number) {
  return page > 1 ? `/articles?page=${page}` : "/articles";
}

const pageLinkClass =
  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={articlesHref(Math.min(page - 1, totalPages))} className={pageLinkClass}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Newer
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground" aria-current="page">
        Page {formatCount(page)} of {formatCount(totalPages)}
      </p>
      {page < totalPages ? (
        <Link href={articlesHref(page + 1)} className={pageLinkClass}>
          Older
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed px-6 py-16 text-center text-muted-foreground">
      {children}
    </div>
  );
}

/** One page of published articles, newest first, with its empty states and pagination. */
export function ArticleList({ result }: { result: Paged<ArticleSummary> }) {
  const { items, total, page, pageSize } = result;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (total === 0) {
    return (
      <EmptyBox>
        <p>No articles yet — check back soon.</p>
      </EmptyBox>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyBox>
        <p className="font-heading text-xl font-semibold text-foreground">This page is empty</p>
        <p className="mt-2 mb-5">
          There {totalPages === 1 ? "is" : "are"} {formatCount(totalPages)}{" "}
          {totalPages === 1 ? "page" : "pages"} of articles.
        </p>
        <Link href={articlesHref(1)} className={`${pageLinkClass} text-foreground`}>
          Go to the first page
        </Link>
      </EmptyBox>
    );
  }

  return (
    <>
      <ul className="divide-y border-y">
        {items.map((article) => (
          <li key={article.id}>
            <Link
              href={`/articles/${encodeURIComponent(article.slug)}`}
              className="group block py-7 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              {article.publishedAt && (
                <time dateTime={article.publishedAt} className="text-sm text-muted-foreground">
                  {formatDate(article.publishedAt)}
                </time>
              )}
              <h2 className="mt-1.5 font-heading text-2xl font-semibold tracking-tight group-hover:text-brand">
                {article.title}
              </h2>
              {article.excerpt && (
                <p className="mt-2 leading-relaxed text-muted-foreground">{article.excerpt}</p>
              )}
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                Read article
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {totalPages > 1 && <Pagination page={page} totalPages={totalPages} />}
    </>
  );
}

/** Placeholder rows shown while the articles load. */
export function ArticleListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading articles">
      <ul aria-hidden="true" className="divide-y border-y">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="space-y-3 py-7">
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
            <div className="h-7 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}
