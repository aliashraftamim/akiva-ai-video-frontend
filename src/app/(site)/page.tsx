import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BoxDirectorySkeleton } from "@/components/box-directory";
import { BoxResults } from "@/components/box-results";
import { BoxSearch, BoxSearchFallback } from "@/components/box-search";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-8 px-4 pt-12 pb-8 sm:px-6 sm:pt-14">
        <div className="max-w-180 flex-[1_1_520px]">
          <p className="mb-3.5 text-[13px] font-semibold tracking-[0.08em] text-brand uppercase">
            The central repository for AI video
          </p>
          <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight sm:text-[52px]">
            Every AI video tool and creator, in one collection.
          </h1>
          <p className="mt-4.5 max-w-150 text-lg leading-relaxed text-muted-foreground">
            Browse the collection, ranked by real visitor clicks. Click any box to open its
            site in a new tab.
          </p>
          <Link
            href="/submit"
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-foreground px-5 font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Add Your Box
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <Suspense fallback={<BoxSearchFallback />}>
          <BoxSearch />
        </Suspense>
      </div>

      <section aria-labelledby="collection-title" className="mx-auto w-full max-w-7xl px-4 pb-18 sm:px-6">
        <Suspense fallback={<BoxDirectorySkeleton />}>
          <BoxResults searchParams={searchParams} />
        </Suspense>
      </section>

      <section className="bg-neutral-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-4 py-16 sm:px-6">
          <div className="max-w-170 flex-[1_1_520px]">
            <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
              Made an AI video tool, or create with one? Add it to the collection.
            </h2>
            <p className="mt-3.5 text-[17px] leading-relaxed text-neutral-300">
              It’s free and needs no account. Send a banner, a name and your website — once
              approved, your box joins the central repository. Then share APVID.COM with your
              audience so they find you here.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex h-13 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-neutral-950 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          >
            Add Your Box
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
