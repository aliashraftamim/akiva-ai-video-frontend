import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BoxCard } from "@/components/box-card";
import type { Paged, PublicBox } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Maximum search length accepted by `GET /api/v1/boxes`. */
export const MAX_QUERY_LENGTH = 100;

export type DirectoryParams = { q: string; page: number };

type RawSearchParams = Record<string, string | string[] | undefined>;

/** Reads `?q=` and `?page=` from the URL; anything invalid falls back to the defaults. */
export function parseDirectoryParams(searchParams: RawSearchParams): DirectoryParams {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

  const q = (first(searchParams.q) ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  const pageText = first(searchParams.page) ?? "";
  const page = /^\d+$/.test(pageText) ? Number(pageText) : 1;

  return { q, page: Number.isSafeInteger(page) && page >= 1 ? page : 1 };
}

/** Homepage URL for the given search and page; defaults are left out of the URL. */
export function directoryHref({ q, page }: DirectoryParams) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

function SectionHeading({ count }: { count?: number }) {
  return (
    <h2 id="collection-title" className="font-heading text-xl font-semibold">
      The collection
      {count !== undefined && (
        <span className="font-medium text-muted-foreground">
          {" "}
          · {formatCount(count)} {count === 1 ? "box" : "boxes"}
        </span>
      )}
    </h2>
  );
}

/** Heading row above the grid; `count` is unknown while loading or after an error. */
export function DirectoryHeader({ count }: { count?: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 pb-5">
      <SectionHeading count={count} />
      <p className="text-sm text-muted-foreground">Ranked by verified clicks</p>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
      <p className="font-heading text-xl font-semibold">{title}</p>
      <p className="mt-2 mb-5 text-muted-foreground">{body}</p>
      <Link
        href="/submit"
        className="inline-flex h-11 items-center rounded-xl border px-4 font-semibold hover:bg-muted"
      >
        Add Your Box
      </Link>
    </div>
  );
}

const pageLinkClass =
  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Pagination({ q, page, totalPages }: { q: string; page: number; totalPages: number }) {
  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={directoryHref({ q, page: Math.min(page - 1, totalPages) })} className={pageLinkClass}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground" aria-current="page">
        Page {formatCount(page)} of {formatCount(totalPages)}
      </p>
      {page < totalPages ? (
        <Link href={directoryHref({ q, page: page + 1 })} className={pageLinkClass}>
          Next
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** One page of the ranked grid, with its empty states and pagination. */
export function BoxDirectory({ result, q }: { result: Paged<PublicBox>; q: string }) {
  const { items, total, page, pageSize } = result;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  // Ranks only make sense on the full ranking, not on a filtered list.
  const rankOffset = q ? undefined : (page - 1) * pageSize;

  let content: React.ReactNode;
  if (total === 0 && !q) {
    content = (
      <EmptyState
        title="The collection is empty for now"
        body="New boxes appear here once they are approved. Be the first to add yours."
      />
    );
  } else if (total === 0) {
    content = (
      <EmptyState
        title={`No boxes match “${q}”`}
        body="Try another name, or add it to the collection yourself."
      />
    );
  } else if (items.length === 0) {
    content = (
      <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <p className="font-heading text-xl font-semibold">This page is empty</p>
        <p className="mt-2 mb-5 text-muted-foreground">
          The collection has {formatCount(totalPages)} {totalPages === 1 ? "page" : "pages"}.
        </p>
        <Link href={directoryHref({ q, page: 1 })} className={pageLinkClass}>
          Go to the first page
        </Link>
      </div>
    );
  } else {
    content = (
      <>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
          {items.map((box, index) => (
            <li key={box.id} className="flex flex-col [&>a]:flex-1">
              <BoxCard box={box} rank={rankOffset === undefined ? undefined : rankOffset + index + 1} />
            </li>
          ))}
        </ul>
        {totalPages > 1 && <Pagination q={q} page={page} totalPages={totalPages} />}
      </>
    );
  }

  return (
    <>
      <DirectoryHeader count={total} />
      {content}
    </>
  );
}

/** Placeholder grid shown while the boxes load. */
export function BoxDirectorySkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading the collection">
      <DirectoryHeader />
      <ul aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="overflow-hidden rounded-2xl border bg-card">
            <div className="aspect-video animate-pulse bg-muted" />
            <div className="flex items-center gap-3 px-4 pt-3.5 pb-4">
              <div className={cn("h-4 animate-pulse rounded bg-muted", index % 2 ? "w-2/5" : "w-3/5")} />
              <div className="ml-auto h-4 w-10 animate-pulse rounded bg-muted" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
