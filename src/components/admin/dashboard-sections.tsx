import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/admin/page-header";
import { BoxBanner } from "@/components/box-card";
import { LoadError } from "@/components/load-error";
import { adminFetchInit } from "@/lib/admin-request";
import { api, assetUrl, type AdminBoxPage, type AdminStats } from "@/lib/api";
import { displayUrl } from "@/lib/box-validation";
import { formatCount } from "@/lib/format";
import { adminLoadErrorMessage } from "@/lib/load-error-message";

/** Newest pending boxes listed on the dashboard; the full queue is on /admin/boxes. */
export const DASHBOARD_QUEUE_SIZE = 5;

export function dashboardTiles(stats: AdminStats) {
  return [
    { label: "Pending review", value: stats.totals.pending, href: "/admin/boxes" },
    { label: "Boxes in the collection", value: stats.totals.approved, href: "/admin/boxes?status=APPROVED" },
    { label: "Articles, drafts included", value: stats.totals.articles, href: "/admin/articles" },
    {
      label: "Clicks, last 30 days",
      value: stats.clicksPerDay.reduce((sum, day) => sum + day.count, 0),
      href: "/admin/stats",
    },
  ];
}

/** Totals from `GET /api/v1/admin/stats`. Render inside `<Suspense>`. */
export async function DashboardTiles() {
  // Outside the try: during prerender `cookies()` rejects on purpose to mark this part
  // dynamic, and that rejection must reach React, not the error state.
  const init = await adminFetchInit();
  let stats: AdminStats;
  try {
    stats = await api.admin.stats(init);
  } catch (error) {
    console.error("Failed to load dashboard totals", error);
    return (
      <div className="mt-8">
        <LoadError title="The totals could not be loaded" message={adminLoadErrorMessage(error)} />
      </div>
    );
  }

  return (
    <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
      {dashboardTiles(stats).map((tile) => (
        <li key={tile.label}>
          <Link
            href={tile.href}
            className="block rounded-2xl border bg-card p-5 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <p className="text-sm text-muted-foreground">{tile.label}</p>
            <p className="mt-2 font-heading text-3xl font-semibold tabular-nums">{formatCount(tile.value)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DashboardTilesSkeleton() {
  return (
    <ul role="status" aria-label="Loading totals" className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} aria-hidden="true" className="rounded-2xl border bg-card p-5">
          <div className="h-4 w-3/5 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-8 w-1/3 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}

function QueueFrame({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="queue-heading" className="mt-10 rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
        <h2 id="queue-heading" className="font-semibold">
          Waiting for review
        </h2>
        <Link href="/admin/boxes" className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-brand">
          Open queue
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {children}
    </section>
  );
}

/** Newest pending boxes from `GET /api/v1/admin/boxes`. Render inside `<Suspense>`. */
export async function DashboardQueue() {
  const init = await adminFetchInit(); // outside the try, see DashboardTiles
  let result: AdminBoxPage;
  try {
    result = await api.admin.listBoxes({ status: "PENDING", pageSize: DASHBOARD_QUEUE_SIZE }, init);
  } catch (error) {
    console.error("Failed to load the pending queue", error);
    return (
      <QueueFrame>
        <div className="p-5">
          <LoadError title="The queue could not be loaded" message={adminLoadErrorMessage(error)} />
        </div>
      </QueueFrame>
    );
  }

  const more = result.total - result.items.length;

  return (
    <QueueFrame>
      {result.items.length === 0 ? (
        <p className="px-5 py-10 text-center text-muted-foreground">
          The queue is empty. New submissions appear here.
        </p>
      ) : (
        <>
          <ul className="divide-y">
            {result.items.map((box) => (
              <li key={box.id} className="flex items-center gap-4 px-5 py-3.5">
                <BoxBanner name={box.name} src={assetUrl(box.bannerUrl)} compact className="w-24 flex-none rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{box.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{displayUrl(box.websiteUrl)}</p>
                </div>
                <StatusBadge status={box.status} />
              </li>
            ))}
          </ul>
          {more > 0 && (
            <p className="border-t px-5 py-3 text-sm text-muted-foreground">
              {formatCount(more)} more in the queue.
            </p>
          )}
        </>
      )}
    </QueueFrame>
  );
}

export function DashboardQueueSkeleton() {
  return (
    <QueueFrame>
      <ul role="status" aria-label="Loading the queue" className="divide-y">
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index} aria-hidden="true" className="flex items-center gap-4 px-5 py-3.5">
            <div className="aspect-video w-24 flex-none animate-pulse rounded-lg bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
            </div>
          </li>
        ))}
      </ul>
    </QueueFrame>
  );
}
