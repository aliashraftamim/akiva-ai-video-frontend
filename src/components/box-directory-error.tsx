"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { DirectoryHeader } from "@/components/box-directory";
import { cn } from "@/lib/utils";

/** Shown when the boxes could not be loaded; "Try again" re-renders the page on the server. */
export function BoxDirectoryError({ message }: { message: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <>
      <DirectoryHeader />
      <div role="alert" className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <p className="font-heading text-xl font-semibold">The collection could not be loaded</p>
        <p className="mt-2 mb-5 text-muted-foreground">{message}</p>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => router.refresh())}
          className="inline-flex h-11 items-center gap-2 rounded-xl border px-4 font-semibold hover:bg-muted disabled:opacity-60"
        >
          <RotateCw className={cn("size-4", pending && "animate-spin")} aria-hidden="true" />
          {pending ? "Trying again…" : "Try again"}
        </button>
      </div>
    </>
  );
}
