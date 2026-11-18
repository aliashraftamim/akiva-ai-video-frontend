"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";
import { directoryHref, MAX_QUERY_LENGTH, parseDirectoryParams } from "@/components/box-directory";

/** Wait this long after the last keystroke before searching. */
export const SEARCH_DEBOUNCE_MS = 300;

type FieldProps = {
  value?: string;
  onChange?: (value: string) => void;
  pending?: boolean;
};

function SearchField({ value, onChange, pending }: FieldProps) {
  return (
    <div className="max-w-105 flex-[1_1_340px]">
      <label htmlFor="box-search" className="mb-2 block text-[13px] font-medium text-muted-foreground">
        Search the collection
      </label>
      <div className="flex h-13 items-center gap-2.5 rounded-xl border border-neutral-300 bg-background px-4 transition-shadow focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15 dark:border-input">
        {pending ? (
          <LoaderCircle className="size-4.5 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : (
          <Search className="size-4.5 text-muted-foreground" aria-hidden="true" />
        )}
        <input
          id="box-search"
          name="q"
          type="search"
          value={value}
          onChange={onChange && ((event) => onChange(event.target.value))}
          readOnly={!onChange}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search by name"
          aria-busy={pending || undefined}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );
}

/** Static stand-in rendered until the search params are available. */
export function BoxSearchFallback() {
  return <SearchField value="" />;
}

/** Search box that keeps `?q=` in the URL, so results are shareable and survive reloads. */
export function BoxSearch() {
  const router = useRouter();
  const urlQuery = parseDirectoryParams({ q: useSearchParams().get("q") ?? undefined }).q;

  const [value, setValue] = useState(urlQuery);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  const [sentQuery, setSentQuery] = useState(urlQuery);
  const [pending, startTransition] = useTransition();

  // Back/forward navigation changes the URL without typing: show its query in the box.
  // A URL change caused by our own search is skipped, so text typed meanwhile is kept.
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    if (urlQuery !== sentQuery) {
      setValue(urlQuery);
      setSentQuery(urlQuery);
    }
  }

  const query = value.trim();

  useEffect(() => {
    if (query === urlQuery) return;
    const timer = setTimeout(() => {
      setSentQuery(query);
      // A new search always starts on the first page.
      startTransition(() => router.replace(directoryHref({ q: query, page: 1 }), { scroll: false }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, urlQuery, router]);

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="contents">
      <SearchField value={value} onChange={setValue} pending={pending} />
    </form>
  );
}
