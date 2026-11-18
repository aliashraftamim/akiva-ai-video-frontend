"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, TrendingUp } from "lucide-react";
import { BoxCard } from "@/components/box-card";
import type { Box } from "@/lib/mock-data";

export function BoxDirectory({ boxes }: { boxes: Box[] }) {
  const [query, setQuery] = useState("");

  const ranked = useMemo(
    () =>
      [...boxes]
        .sort((a, b) => b.clickCount - a.clickCount)
        .map((box, index) => ({ box, rank: index + 1 })),
    [boxes],
  );

  const q = query.trim().toLowerCase();
  const visible = q
    ? ranked.filter(
        ({ box }) =>
          box.name.toLowerCase().includes(q) || box.domain.toLowerCase().includes(q),
      )
    : ranked;

  return (
    <>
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
        </div>
        <div className="max-w-105 flex-[1_1_340px]">
          <label htmlFor="box-search" className="mb-2 block text-[13px] font-medium text-muted-foreground">
            Search the collection
          </label>
          <div className="flex h-13 items-center gap-2.5 rounded-xl border border-neutral-300 bg-background px-4 transition-shadow focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15 dark:border-input">
            <Search className="size-4.5 text-muted-foreground" aria-hidden="true" />
            <input
              id="box-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or website"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </div>

      <section aria-labelledby="collection-title" className="mx-auto w-full max-w-7xl px-4 pb-18 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 pb-5">
          <h2 id="collection-title" className="font-heading text-xl font-semibold">
            The collection{" "}
            <span className="font-medium text-muted-foreground">· {visible.length} boxes</span>
          </h2>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="size-4" aria-hidden="true" />
            Ranked by verified clicks
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
            <p className="font-heading text-xl font-semibold">No boxes match “{query.trim()}”</p>
            <p className="mt-2 mb-5 text-muted-foreground">
              Try another name — or add it to the collection yourself.
            </p>
            <Link
              href="/submit"
              className="inline-flex h-11 items-center rounded-xl border px-4 font-semibold hover:bg-muted"
            >
              Add Your Box
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
            {visible.map(({ box, rank }) => (
              <li key={box.id} className="flex flex-col [&>a]:flex-1">
                <BoxCard box={box} rank={rank} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
