import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SubmitBoxForm } from "@/components/submit-box-form";

export const metadata: Metadata = {
  title: "Add Your Box",
  description: "Add your AI video tool or channel to the APVID.COM collection. Free, no account.",
};

export default function SubmitPage() {
  return (
    <main className="w-full bg-neutral-50 dark:bg-background">
      <div className="mx-auto max-w-280 px-4 pt-12 pb-20 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to the collection
        </Link>
        <h1 className="mt-4 font-heading text-4xl leading-tight font-semibold tracking-tight sm:text-[44px]">
          Add your box to the collection
        </h1>
        <p className="mt-3.5 max-w-170 text-lg leading-relaxed text-muted-foreground">
          Welcome — APVID.COM is a central repository built by its community. Share your AI
          video tool or channel; no account, no fee. We review every box before it goes live.
        </p>
        <SubmitBoxForm />
      </div>
    </main>
  );
}
