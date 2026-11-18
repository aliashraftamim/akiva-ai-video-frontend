import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { articles, formatDate, getArticle } from "@/lib/mock-data";

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata(props: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const article = getArticle(slug);
  return article ? { title: article.title, description: article.excerpt } : {};
}

export default async function ArticlePage(props: PageProps<"/articles/[slug]">) {
  const { slug } = await props.params;
  const article = getArticle(slug);
  if (!article) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-12 pb-20 sm:px-6">
      <Link
        href="/articles"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All articles
      </Link>
      <article className="mt-6">
        <time dateTime={article.publishedAt} className="text-sm text-muted-foreground">
          {formatDate(article.publishedAt)}
        </time>
        <h1 className="mt-2 font-heading text-4xl leading-tight font-semibold tracking-tight sm:text-[44px]">
          {article.title}
        </h1>
        <p className="mt-4 text-xl leading-relaxed text-muted-foreground">{article.excerpt}</p>
        {/* TODO(T14): render sanitized markdown from the API here. */}
        <div className="mt-10 space-y-5 border-t pt-10 text-[17px] leading-[1.75]">
          {article.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        {article.sourceUrl && (
          <a
            href={article.sourceUrl}
            target="_blank"
            rel="noopener"
            className="mt-10 inline-flex items-center gap-1.5 font-semibold hover:text-brand"
          >
            Read the original source
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        )}
      </article>
    </main>
  );
}
