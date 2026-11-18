import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ClicksChart } from "@/components/admin/clicks-chart";
import { BoxBanner } from "@/components/box-card";
import { adminBoxes, dailyClicks } from "@/lib/mock-admin";
import { formatCount } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Stats" };

export default function AdminStatsPage() {
  // TODO(T18): load from GET /api/admin/stats (T10).
  const ranked = adminBoxes
    .filter((box) => box.status === "APPROVED")
    .sort((a, b) => b.clickCount - a.clickCount);
  const totalClicks = ranked.reduce((sum, box) => sum + box.clickCount, 0);
  const topClicks = ranked[0]?.clickCount ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader title="Stats" description="Verified clicks across the collection." />

      <div className="mt-8">
        <ClicksChart data={dailyClicks} />
      </div>

      <section aria-labelledby="ranking-heading" className="mt-6 overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-4">
          <h2 id="ranking-heading" className="font-semibold">
            Ranking
          </h2>
          <p className="text-sm text-muted-foreground">
            {formatCount(totalClicks)} clicks all time · {ranked.length} boxes
          </p>
        </div>
        {ranked.length === 0 ? (
          <p className="px-6 py-16 text-center text-muted-foreground">No approved boxes yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-140 text-sm">
              <thead className="text-left text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="w-14 px-5 py-2.5 font-medium">#</th>
                  <th scope="col" className="px-2 py-2.5 font-medium">Box</th>
                  <th scope="col" className="w-[40%] px-2 py-2.5 font-medium">Share of clicks</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Clicks</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ranked.map((box, index) => (
                  <tr key={box.id}>
                    <td className="px-5 py-3 font-semibold tabular-nums">{index + 1}</td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-3">
                        <BoxBanner name={box.name} banner={box.banner} compact className="w-14 flex-none rounded-md" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{box.name}</p>
                          <p className="truncate text-muted-foreground">{box.domain}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-brand" style={{ width: `${(box.clickCount / topClicks) * 100}%` }} />
                        </div>
                        <span className="w-11 text-right text-muted-foreground tabular-nums">
                          {((box.clickCount / totalClicks) * 100).toFixed(1)}%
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
    </main>
  );
}
