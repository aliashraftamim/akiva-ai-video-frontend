import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArticleResults } from "./article-results";

const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const summary = (n: number) => ({
  id: `a${n}`,
  title: `Article ${n}`,
  slug: `article-${n}`,
  excerpt: n % 2 ? `Excerpt ${n}` : null,
  publishedAt: "2026-11-12T09:00:00.000Z",
});

async function renderResults(searchParams: Record<string, string> = {}) {
  render(await ArticleResults({ searchParams: Promise.resolve(searchParams) }));
}

describe("ArticleResults", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
    refresh.mockClear();
  });

  it("requests the page from the URL and lists the articles with links and dates", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ page: 2, pageSize: 10, total: 12, items: [summary(1), summary(2)] }),
    );

    await renderResults({ page: "2" });

    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:5000/api/v1/articles?page=2&pageSize=10");
    expect(screen.getByRole("link", { name: /Article 1/ })).toHaveAttribute("href", "/articles/article-1");
    expect(screen.getByText("Excerpt 1")).toBeInTheDocument();
    expect(screen.getAllByText("November 12, 2026")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Newer/ })).toHaveAttribute("href", "/articles");
    expect(screen.queryByRole("link", { name: /Older/ })).not.toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  it("falls back to page 1 for an invalid page and hides pagination on a single page", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ page: 1, pageSize: 10, total: 1, items: [summary(1)] }));

    await renderResults({ page: "abc" });

    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:5000/api/v1/articles?page=1&pageSize=10");
    expect(screen.queryByRole("navigation", { name: "Pages" })).not.toBeInTheDocument();
  });

  it("links to the next page of older articles", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ page: 1, pageSize: 10, total: 25, items: [summary(1)] }));

    await renderResults();

    expect(screen.getByRole("link", { name: /Older/ })).toHaveAttribute("href", "/articles?page=2");
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
  });

  it("shows the empty state when nothing is published", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ page: 1, pageSize: 10, total: 0, items: [] }));

    await renderResults();

    expect(screen.getByText("No articles yet — check back soon.")).toBeInTheDocument();
  });

  it("offers the first page when the page is out of range", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ page: 9, pageSize: 10, total: 12, items: [] }));

    await renderResults({ page: "9" });

    expect(screen.getByText("This page is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the first page" })).toHaveAttribute("href", "/articles");
  });

  it("shows an error with a retry button when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));

    await renderResults();

    expect(screen.getByRole("alert")).toHaveTextContent("The articles could not be loaded");
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong on our side.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("explains a rate limit and survives an unreachable API", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: "Too many requests" }, 429));
    await renderResults();
    expect(screen.getByRole("alert")).toHaveTextContent("Too many requests right now.");

    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await renderResults();
    expect(screen.getAllByRole("alert")[1]).toHaveTextContent("The articles could not be loaded");
  });
});
