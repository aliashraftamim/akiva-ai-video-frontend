import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArticleContent, ArticleContentSkeleton, loadArticle } from "@/components/article-content";
import { isApiError } from "@/lib/api";

export async function generateMetadata(props: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  try {
    const article = await loadArticle(slug);
    return { title: article.title, description: article.excerpt ?? undefined };
  } catch (error) {
    // The page itself renders the 404 or the error state; metadata just falls back.
    return { title: isApiError(error) && error.isNotFound ? "Article not found" : "Articles" };
  }
}

export default function ArticlePage(props: PageProps<"/articles/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-12 pb-20 sm:px-6">
      <Link
        href="/articles"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All articles
      </Link>
      <Suspense fallback={<ArticleContentSkeleton />}>
        <ArticleContent params={props.params} />
      </Suspense>
    </main>
  );
}
