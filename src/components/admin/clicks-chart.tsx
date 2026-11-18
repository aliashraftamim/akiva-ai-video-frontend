"use client";

import { useState } from "react";
import type { AdminStats } from "@/lib/api";
import { formatCount, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type DailyClicks = AdminStats["clicksPerDay"][number];

const ranges = [7, 30] as const;

// Labels are written capitalized (not CSS `capitalize`) so screen readers get the same name.
const views = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Table" },
] as const;

/**
 * Top of the y axis: the peak rounded up to its leading digit (1,234 → 2,000), and
 * even and at least 2 so the middle tick is a whole number.
 */
export function niceMax(peak: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(peak, 1)));
  const max = Math.max(2, Math.ceil(peak / step) * step);
  return max % 2 === 0 ? max : max + 1;
}

/** `data` is oldest first, one entry per day (the API sends 30). */
export function ClicksChart({ data }: { data: DailyClicks[] }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(30);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [active, setActive] = useState<number | null>(null);

  const days = data.slice(-range);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const max = niceMax(Math.max(0, ...days.map((day) => day.count)));
  const ticks = [max, max / 2, 0];
  const hovered = active === null ? null : days[active];

  return (
    <section aria-labelledby="clicks-heading" className="rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="clicks-heading" className="font-semibold">
            Verified clicks per day
          </h2>
          <p className="mt-1 font-heading text-3xl font-semibold tabular-nums">{formatCount(total)}</p>
          <p className="text-sm text-muted-foreground">in the last {range} days</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Date range" className="flex rounded-lg border p-0.5">
            {ranges.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={range === value}
                onClick={() => {
                  setRange(value);
                  setActive(null);
                }}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[13px] font-medium text-muted-foreground",
                  range === value && "bg-muted text-foreground",
                )}
              >
                {value} days
              </button>
            ))}
          </div>
          <div role="group" aria-label="View" className="flex rounded-lg border p-0.5">
            {views.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[13px] font-medium text-muted-foreground",
                  view === value && "bg-muted text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {total === 0 ? (
        <p className="mt-6 py-16 text-center text-muted-foreground">
          No verified clicks in the last {range} days.
        </p>
      ) : view === "table" ? (
        <div className="mt-6 max-h-80 overflow-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 text-right font-medium">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[...days].reverse().map((day) => (
                <tr key={day.date}>
                  <td className="px-4 py-2">{formatShortDate(day.date)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatCount(day.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 flex gap-3">
          <div aria-hidden="true" className="flex h-56 flex-col justify-between text-right text-xs text-muted-foreground tabular-nums">
            {ticks.map((tick) => (
              <span key={tick} className="-translate-y-1/2 last:translate-y-1/2">
                {formatCount(tick)}
              </span>
            ))}
          </div>
          <div className="relative min-w-0 flex-1">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-56">
              {ticks.map((tick, index) => (
                <div
                  key={tick}
                  className={cn("absolute inset-x-0 border-t", index === ticks.length - 1 ? "border-neutral-400 dark:border-white/30" : "border-dashed border-neutral-200 dark:border-white/10")}
                  style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
                />
              ))}
            </div>

            {hovered && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-3 py-2 text-sm whitespace-nowrap shadow-md"
                style={{ left: `${((active + 0.5) / days.length) * 100}%` }}
              >
                <div className="text-muted-foreground">{formatShortDate(hovered.date)}</div>
                <div className="font-semibold tabular-nums">{formatCount(hovered.count)} clicks</div>
              </div>
            )}

            <ul
              aria-label={`Clicks per day, last ${range} days`}
              className="relative flex h-56 items-end"
              onMouseLeave={() => setActive(null)}
            >
              {days.map((day, index) => (
                <li
                  key={day.date}
                  tabIndex={0}
                  aria-label={`${formatShortDate(day.date)}: ${formatCount(day.count)} clicks`}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  className="flex h-full flex-1 items-end px-px outline-none focus-visible:bg-brand/10"
                >
                  <div
                    className={cn(
                      "w-full rounded-t-[4px] bg-brand transition-opacity",
                      active !== null && active !== index && "opacity-40",
                    )}
                    style={{ height: `${(day.count / max) * 100}%` }}
                  />
                </li>
              ))}
            </ul>

            <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>{formatShortDate(days[0].date)}</span>
              <span>{formatShortDate(days[days.length - 1].date)}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
