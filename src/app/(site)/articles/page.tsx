import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { articles, formatDate } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Articles",
  description: "Curated articles about AI video tools, techniques and creators.",
};

export default function ArticlesPage() {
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

      {articles.length === 0 ? (
        <p className="mt-12 rounded-2xl border border-dashed px-6 py-16 text-center text-muted-foreground">
          No articles yet — check back soon.
        </p>
      ) : (
        <ul className="mt-10 divide-y border-y">
          {articles.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/articles/${article.slug}`}
                className="group block py-7 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
              >
                <time dateTime={article.publishedAt} className="text-sm text-muted-foreground">
                  {formatDate(article.publishedAt)}
                </time>
                <h2 className="mt-1.5 font-heading text-2xl font-semibold tracking-tight group-hover:text-brand">
                  {article.title}
                </h2>
                <p className="mt-2 leading-relaxed text-muted-foreground">{article.excerpt}</p>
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
      )}
    </main>
  );
}
