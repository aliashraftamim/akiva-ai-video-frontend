import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AdminPageHeader, StatusBadge } from "@/components/admin/page-header";
import { BoxBanner } from "@/components/box-card";
import { adminArticles, adminBoxes, dailyClicks } from "@/lib/mock-admin";
import { formatCount } from "@/lib/mock-data";

export default function AdminDashboardPage() {
  const pending = adminBoxes.filter((box) => box.status === "PENDING");
  const approved = adminBoxes.filter((box) => box.status === "APPROVED");
  const published = adminArticles.filter((article) => article.publishedAt).length;
  const clicks30d = dailyClicks.reduce((sum, day) => sum + day.clicks, 0);

  const tiles = [
    { label: "Pending review", value: pending.length, href: "/admin/boxes" },
    { label: "Boxes in the collection", value: approved.length, href: "/admin/boxes?status=APPROVED" },
    { label: "Published articles", value: published, href: "/admin/articles" },
    { label: "Clicks, last 30 days", value: clicks30d, href: "/admin/stats" },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader title="Dashboard" description="An overview of the central repository." />

      <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link
              href={tile.href}
              className="block rounded-2xl border bg-card p-5 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-brand"
            >
              <p className="text-sm text-muted-foreground">{tile.label}</p>
              <p className="mt-2 font-heading text-3xl font-semibold tabular-nums">
                {formatCount(tile.value)}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10 rounded-2xl border bg-card">
        <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
          <h2 className="font-semibold">Waiting for review</h2>
          <Link
            href="/admin/boxes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-brand"
          >
            Open queue
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="px-5 py-10 text-center text-muted-foreground">
            The queue is empty. New submissions appear here.
          </p>
        ) : (
          <ul className="divide-y">
            {pending.map((box) => (
              <li key={box.id} className="flex items-center gap-4 px-5 py-3.5">
                <BoxBanner name={box.name} banner={box.banner} compact className="w-24 flex-none rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{box.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{box.domain}</p>
                </div>
                <StatusBadge status={box.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
