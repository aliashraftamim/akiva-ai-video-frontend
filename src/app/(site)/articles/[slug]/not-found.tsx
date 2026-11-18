import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ArticleNotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-12 pb-20 sm:px-6">
      <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <h1 className="font-heading text-2xl font-semibold">Article not found</h1>
        <p className="mt-2 mb-5 text-muted-foreground">
          It may have been unpublished, or the link is mistyped.
        </p>
        <Link
          href="/articles"
          className="inline-flex h-11 items-center gap-2 rounded-xl border px-4 font-semibold hover:bg-muted"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          All articles
        </Link>
      </div>
    </main>
  );
}
