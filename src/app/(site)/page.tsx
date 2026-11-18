import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BoxDirectory } from "@/components/box-directory";
import { boxes } from "@/lib/mock-data";

export default function HomePage() {
  return (
    <main>
      <BoxDirectory boxes={boxes} />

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
