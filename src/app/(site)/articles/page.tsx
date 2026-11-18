import { Suspense } from "react";
import type { Metadata } from "next";
import { ArticleListSkeleton } from "@/components/article-list";
import { ArticleResults } from "@/components/article-results";

export const metadata: Metadata = {
  title: "Articles",
  description: "Curated articles about AI video tools, techniques and creators.",
};

export default function ArticlesPage({ searchParams }: PageProps<"/articles">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pt-12 pb-20 sm:px-6 sm:pt-14">
      <p className="mb-3.5 text-[13px] font-semibold tracking-[0.08em] text-brand uppercase">
        Articles
      </p>
      <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
        Reading on AI video
      </h1>
      <p className="mt-4 max-w-150 text-lg leading-relaxed text-muted-foreground">
        Curated guides and notes to go with the collection.
      </p>

      <div className="mt-10">
        <Suspense fallback={<ArticleListSkeleton />}>
          <ArticleResults searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
