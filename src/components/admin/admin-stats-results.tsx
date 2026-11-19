import { ClicksChart } from "@/components/admin/clicks-chart";
import { BoxBanner } from "@/components/box-card";
import { LoadError } from "@/components/load-error";
import { adminFetchInit } from "@/lib/admin-request";
import { api, assetUrl, type AdminStats } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { adminLoadErrorMessage } from "@/lib/load-error-message";

/** Share of all clicks as a percentage with one decimal ("12.5%"); "0%" when there are none. */
export function clickShare(clicks: number, total: number): string {
  return total > 0 ? `${((clicks / total) * 100).toFixed(1)}%` : "0%";
}

/** Loads `GET /api/v1/admin/stats` at request time. Render inside `<Suspense>`. */
export async function AdminStatsResults() {
  // Read the cookie outside the try: during prerender `cookies()` rejects on purpose to
  // mark this part dynamic, and that rejection must reach React, not the error state.
  const init = await adminFetchInit();
  let stats: AdminStats;
  try {
    stats = await api.admin.stats(init);
  } catch (error) {
    console.error("Failed to load admin stats", error);
    return (
      <div className="mt-8">
        <LoadError title="The stats could not be loaded" message={adminLoadErrorMessage(error)} />
      </div>
    );
  }

  return (
    <>
      <div className="mt-8">
        <ClicksChart data={stats.clicksPerDay} />
      </div>
      <RankingTable boxes={stats.topBoxes} totals={stats.totals} />
    </>
  );
}

function RankingTable({ boxes, totals }: { boxes: AdminStats["topBoxes"]; totals: AdminStats["totals"] }) {
  // The API sends the boxes ranked by clicks, so the first one sets the bar scale.
  const topClicks = boxes[0]?.clickCount ?? 0;

  return (
    <section aria-labelledby="ranking-heading" className="mt-6 overflow-hidden rounded-2xl border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-4">
        <h2 id="ranking-heading" className="font-semibold">
          Top {boxes.length || 10} boxes
        </h2>
        <p className="text-sm text-muted-foreground">
          {formatCount(totals.clicks)} clicks all time · {formatCount(totals.approved)} boxes in the collection
        </p>
      </div>
      {boxes.length === 0 ? (
        <p className="px-6 py-16 text-center text-muted-foreground">No approved boxes yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-140 text-sm">
            <thead className="text-left text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="w-14 px-5 py-2.5 font-medium">
                  #
                </th>
                <th scope="col" className="px-2 py-2.5 font-medium">
                  Box
                </th>
                <th scope="col" className="w-[40%] px-2 py-2.5 font-medium">
                  Share of clicks
                </th>
                <th scope="col" className="px-5 py-2.5 text-right font-medium">
                  Clicks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {boxes.map((box, index) => (
                <tr key={box.id}>
                  <td className="px-5 py-3 font-semibold tabular-nums">{index + 1}</td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-3">
                      <BoxBanner name={box.name} src={assetUrl(box.bannerUrl)} compact className="w-14 flex-none rounded-md" />
                      <p className="min-w-0 truncate font-semibold">{box.name}</p>
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-3">
                      <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${topClicks > 0 ? (box.clickCount / topClicks) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="w-13 text-right text-muted-foreground tabular-nums">
                        {clickShare(box.clickCount, totals.clicks)}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCount(box.clickCount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Placeholder chart and rows shown while the stats load. */
export function AdminStatsResultsSkeleton() {
  return (
    <div role="status" aria-label="Loading stats" className="mt-8 space-y-6">
      <div aria-hidden="true" className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="h-4 w-40 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-8 w-28 animate-pulse rounded bg-muted" />
        <div className="mt-6 h-56 animate-pulse rounded-xl bg-muted" />
      </div>
      <ul aria-hidden="true" className="divide-y overflow-hidden rounded-2xl border bg-card">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className="flex items-center gap-4 px-5 py-3.5">
            <div className="aspect-video w-14 flex-none animate-pulse rounded-md bg-muted" />
            <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
            <div className="h-4 w-12 animate-pulse rounded bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}
