import { cache } from "react";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { LoadError } from "@/components/load-error";
import { MarkdownView } from "@/components/markdown-view";
import { api, isApiError, type Article } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { loadErrorMessage } from "@/lib/load-error-message";

/** One request per slug per render, shared by `generateMetadata` and the page. */
export const loadArticle = cache((slug: string) => api.getArticle(slug));

type Props = { params: Promise<{ slug: string }> };

/** Loads a published article at request time; unknown or draft slugs → 404. Render inside `<Suspense>`. */
export async function ArticleContent({ params }: Props) {
  const { slug } = await params;

  let article: Article;
  try {
    article = await loadArticle(slug);
  } catch (error) {
    if (isApiError(error) && error.isNotFound) notFound();
    console.error("Failed to load article", error);
    return <LoadError title="This article could not be loaded" message={loadErrorMessage(error)} />;
  }

  const sourceUrl = article.sourceUrl && /^https?:\/\//i.test(article.sourceUrl) ? article.sourceUrl : null;

  return (
    <article className="mt-6">
      {article.publishedAt && (
        <time dateTime={article.publishedAt} className="text-sm text-muted-foreground">
          {formatDate(article.publishedAt)}
        </time>
      )}
      <h1 className="mt-2 font-heading text-4xl leading-tight font-semibold tracking-tight sm:text-[44px]">
        {article.title}
      </h1>
      {article.excerpt && (
        <p className="mt-4 text-xl leading-relaxed text-muted-foreground">{article.excerpt}</p>
      )}
      <MarkdownView source={article.content} className="mt-10 border-t pt-10 text-[17px]" />
      {sourceUrl && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener nofollow"
          className="mt-10 inline-flex items-center gap-1.5 font-semibold hover:text-brand"
        >
          Read the original source
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

/** Placeholder shown while the article loads. */
export function ArticleContentSkeleton() {
  return (
    <div role="status" aria-label="Loading the article" className="mt-6">
      <div aria-hidden="true" className="space-y-4">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
        <div className="h-11 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-6 w-full animate-pulse rounded bg-muted" />
        <div className="mt-10 space-y-3 border-t pt-10">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-4 animate-pulse rounded bg-muted" style={{ width: `${95 - (index % 3) * 12}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
