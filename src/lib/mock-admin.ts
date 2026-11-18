// Placeholder admin articles for the screens not yet wired to the API. Replace with
// calls to the typed API client in T17; the dashboard, boxes (T16) and stats (T18)
// screens already use the API.

import { articles } from "@/lib/mock-data";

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
