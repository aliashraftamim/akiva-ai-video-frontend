import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArticleContent } from "./article-content";

const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);

vi.mock("next/navigation", () => ({
  notFound,
  useRouter: () => ({ refresh: vi.fn() }),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const article = {
  id: "a1",
  title: "Prompting for consistent characters",
  slug: "prompting-for-consistent-characters",
  excerpt: "Techniques creators use.",
  publishedAt: "2026-11-05T10:00:00.000Z",
  sourceUrl: "https://source.example.com/post",
  content: "## Fixed descriptors\n\nReuse **one** description.\n\n<script>alert(1)</script>",
};

const renderArticle = async (slug = article.slug) =>
  render(await ArticleContent({ params: Promise.resolve({ slug }) }));

describe("ArticleContent", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
    notFound.mockClear();
  });

  it("renders the article with its markdown, date and source link", async () => {
    fetchMock.mockResolvedValue(jsonResponse(article));

    const { container } = await renderArticle();

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "http://localhost:5000/api/v1/articles/prompting-for-consistent-characters",
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(article.title);
    expect(screen.getByText("November 5, 2026")).toBeInTheDocument();
    expect(screen.getByText("Techniques creators use.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fixed descriptors" })).toBeInTheDocument();
    expect(screen.getByText("one").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: /original source/ })).toHaveAttribute("href", article.sourceUrl);
    expect(container.querySelector("script")).toBeNull();
  });

  it("encodes the slug in the request", async () => {
    fetchMock.mockResolvedValue(jsonResponse(article));

    await renderArticle("a b/c");

    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:5000/api/v1/articles/a%20b%2Fc");
  });

  it("leaves out a missing excerpt and a non-http source link", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...article, excerpt: null, sourceUrl: "javascript:alert(1)" }));

    await renderArticle();

    expect(screen.queryByText("Techniques creators use.")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /original source/ })).not.toBeInTheDocument();
  });

  it("calls notFound for an unknown or unpublished slug", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Not found" }, 404));

    await expect(ArticleContent({ params: Promise.resolve({ slug: "draft" }) })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(notFound).toHaveBeenCalledTimes(1);
  });

  it("shows an error state when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));

    await renderArticle();

    expect(screen.getByRole("alert")).toHaveTextContent("This article could not be loaded");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(notFound).not.toHaveBeenCalled();
  });
});
