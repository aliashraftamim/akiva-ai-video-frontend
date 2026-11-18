import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleEditor } from "@/components/admin/article-editor";
import { ArticleList } from "@/components/admin/article-list";
import { LoadError } from "@/components/load-error";
import { adminFetchInit } from "@/lib/admin-request";
import { api, type Article } from "@/lib/api";
import { adminLoadErrorMessage } from "@/lib/load-error-message";

/** Every article, drafts included (the admin list is not paginated). */
async function loadAdminArticles(init: RequestInit): Promise<Article[]> {
  const { items } = await api.admin.listArticles(init);
  return items;
}

/** Loads the admin article list at request time. Render inside `<Suspense>`. */
export async function AdminArticleResults() {
  // Outside the try: during prerendering cookies() rejects on purpose, and React must see it.
  const init = await adminFetchInit();
  let articles: Article[];
  try {
    articles = await loadAdminArticles(init);
  } catch (error) {
    console.error("Failed to load admin articles", error);
    return (
      <div className="mt-8">
        <LoadError title="The articles could not be loaded" message={adminLoadErrorMessage(error)} />
      </div>
    );
  }
  return <ArticleList articles={articles} />;
}

type EditProps = { params: Promise<{ id: string }> };

/**
 * Loads one article for editing. The API has no single-article admin route, so it is
 * picked from the full list (drafts included). Render inside `<Suspense>`.
 */
export async function AdminArticleEdit({ params }: EditProps) {
  const { id } = await params;
  const init = await adminFetchInit();

  let article: Article | undefined;
  try {
    article = (await loadAdminArticles(init)).find((item) => item.id === id);
  } catch (error) {
    console.error("Failed to load article for editing", error);
    return (
      <EditorFrame>
        <LoadError title="This article could not be loaded" message={adminLoadErrorMessage(error)} />
      </EditorFrame>
    );
  }

  if (!article) {
    return (
      <EditorFrame>
        <div className="rounded-2xl border bg-card px-6 py-16 text-center">
          <h1 className="font-heading text-2xl font-semibold">Article not found</h1>
          <p className="mt-2 text-muted-foreground">It may have been deleted.</p>
        </div>
      </EditorFrame>
    );
  }

  return <ArticleEditor key={article.id} article={article} />;
}

function EditorFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <BackLink />
      <div className="mt-6">{children}</div>
    </main>
  );
}

export function BackLink() {
  return (
    <Link
      href="/admin/articles"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      All articles
    </Link>
  );
}

/** Placeholder rows shown while the article list loads. */
export function AdminArticleResultsSkeleton() {
  return (
    <div role="status" aria-label="Loading articles" className="mt-8">
      <ul aria-hidden="true" className="divide-y overflow-hidden rounded-2xl border bg-card">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="space-y-2 px-5 py-4">
            <div className="h-4 w-2/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Placeholder shown while the article to edit loads. */
export function AdminArticleEditSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <BackLink />
      <div role="status" aria-label="Loading the article" className="mt-6">
        <div aria-hidden="true" className="space-y-4">
          <div className="h-9 w-48 animate-pulse rounded bg-muted" />
          <div className="h-96 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    </main>
  );
}
