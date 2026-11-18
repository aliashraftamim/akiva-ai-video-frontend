import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Article } from "@/lib/api";
import { ArticleList } from "./article-list";

const refresh = vi.fn();
const clearSession = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  usePathname: () => "/admin/articles",
}));

vi.mock("@/app/admin/actions", () => ({
  clearSession: (next?: string) => clearSession(next),
}));

const draft: Article = {
  id: "a1",
  title: "Draft post",
  slug: "draft-post",
  excerpt: null,
  publishedAt: null,
  content: "Body",
  sourceUrl: null,
};
const live: Article = { ...draft, id: "a2", title: "Live post", slug: "live-post", publishedAt: "2026-11-10T08:00:00.000Z" };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("ArticleList", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    refresh.mockClear();
    clearSession.mockClear();
  });

  it("lists drafts and published articles with their status", () => {
    render(<ArticleList articles={[draft, live]} />);

    expect(screen.getByText("Not published · /articles/draft-post")).toBeInTheDocument();
    expect(screen.getByText("Published November 10, 2026 · /articles/live-post")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Published: Draft post" })).not.toBeChecked();
    expect(screen.getByRole("switch", { name: "Published: Live post" })).toBeChecked();
    expect(screen.getByRole("link", { name: "Edit Draft post" })).toHaveAttribute("href", "/admin/articles/a1");
  });

  it("shows an empty state", () => {
    render(<ArticleList articles={[]} />);
    expect(screen.getByText("No articles yet. Create the first one.")).toBeInTheDocument();
  });

  it("publishes with PATCH, shows the saved state and refreshes", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ ...draft, publishedAt: "2026-11-18T09:00:00.000Z" }));
    render(<ArticleList articles={[draft]} />);

    await user.click(screen.getByRole("switch", { name: "Published: Draft post" }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://localhost:5000/api/admin/articles/a1");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ published: true });
    expect(await screen.findByText("Published November 18, 2026 · /articles/draft-post")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Draft post published.");
    expect(refresh).toHaveBeenCalled();
  });

  it("unpublishes a live article", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ ...live, publishedAt: null }));
    render(<ArticleList articles={[live]} />);

    await user.click(screen.getByRole("switch", { name: "Published: Live post" }));

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ published: false });
    expect(await screen.findByText("Not published · /articles/live-post")).toBeInTheDocument();
  });

  it("deletes only after confirmation", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    render(<ArticleList articles={[draft, live]} />);

    await user.click(screen.getByRole("button", { name: "Delete Draft post" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete Draft post" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(fetchMock.mock.calls[0][1]?.method).toBe("DELETE");
    expect(screen.queryByText("Draft post")).not.toBeInTheDocument();
    expect(screen.getByText("Live post")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Draft post deleted.");
  });

  it("keeps the row and explains a failure", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ message: "Boom" }, 500));
    render(<ArticleList articles={[draft]} />);

    await user.click(screen.getByRole("switch", { name: "Published: Draft post" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The server could not save the change");
    expect(screen.getByRole("switch", { name: "Published: Draft post" })).not.toBeChecked();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes the list when the article is already gone", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ message: "Article not found" }, 404));
    render(<ArticleList articles={[draft]} />);

    await user.click(screen.getByRole("button", { name: "Delete Draft post" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Draft post no longer exists");
    expect(refresh).toHaveBeenCalled();
  });

  it("signs out when the session has ended", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));
    render(<ArticleList articles={[draft]} />);

    await user.click(screen.getByRole("switch", { name: "Published: Draft post" }));

    expect(clearSession).toHaveBeenCalledWith("/admin/articles");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
