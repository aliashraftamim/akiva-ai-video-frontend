// Placeholder admin data used until the admin API (T8, T9, T10) is ready.
// Replace with calls to the typed API client in T16–T18.

import { articles, boxes, type Box } from "@/lib/mock-data";

export type BoxStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AdminBox = Box & { status: BoxStatus; createdAt: string };

export type AdminArticle = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  sourceUrl: string;
  content: string;
  /** null means draft. */
  publishedAt: string | null;
};

export type DailyClicks = { date: string; clicks: number };

type SubmittedSeed = Pick<AdminBox, "id" | "name" | "domain" | "status" | "createdAt">;

const submittedSeeds: SubmittedSeed[] = [
  { id: "p1", name: "Motionmint", domain: "motionmint.ai", status: "PENDING", createdAt: "2026-11-17" },
  { id: "p2", name: "Tara Makes Films", domain: "youtube.com/@tarafilms", status: "PENDING", createdAt: "2026-11-17" },
  { id: "p3", name: "Promptreel", domain: "promptreel.io", status: "PENDING", createdAt: "2026-11-16" },
  { id: "r1", name: "Free Views Now", domain: "freeviews.example", status: "REJECTED", createdAt: "2026-11-10" },
];

const submitted: AdminBox[] = submittedSeeds.map((box) => ({
  ...box,
  url: `https://example.com/?box=${box.id}`,
  clickCount: 0,
  banner: { bg: "#F5F5F5", fg: "#171717", accent: "#A3A3A3" },
}));

export const adminBoxes: AdminBox[] = [
  ...submitted,
  ...boxes.map((box, index) => ({
    ...box,
    status: "APPROVED" as const,
    createdAt: `2026-10-${String(28 - index * 2).padStart(2, "0")}`,
  })),
];

export const adminArticles: AdminArticle[] = [
  {
    id: "a0",
    title: "What verified clicks mean on APVID.COM",
    slug: "what-verified-clicks-mean",
    excerpt: "How the collection ranks boxes, and why repeat clicks do not count twice.",
    sourceUrl: "",
    content:
      "## Ranking\n\nEvery box in the collection is ranked by **verified clicks**. A click counts once per visitor per day.\n\n- No sign-up needed\n- Bots are filtered\n\nRead more on the [home page](https://apvid.com).",
    publishedAt: null,
  },
  ...articles.map((article, index) => ({
    id: `a${index + 1}`,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    sourceUrl: article.sourceUrl ?? "",
    content: article.body.join("\n\n"),
    publishedAt: article.publishedAt,
  })),
];

export function getAdminArticle(id: string) {
  return adminArticles.find((article) => article.id === id);
}

/** 30 days of clicks ending on 2026-11-17, with a weekly rhythm and slow growth. */
export const dailyClicks: DailyClicks[] = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 9, 19 + index));
  const weekday = date.getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
  const clicks = Math.round((1650 + index * 28 + ((index * 37) % 11) * 24) * weekend);
  return { date: date.toISOString().slice(0, 10), clicks };
});

export function formatShortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
