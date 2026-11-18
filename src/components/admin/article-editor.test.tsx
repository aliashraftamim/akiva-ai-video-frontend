import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Article } from "@/lib/api";
import { ArticleEditor } from "./article-editor";

const push = vi.fn();
const refresh = vi.fn();
const clearSession = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
  usePathname: () => "/admin/articles/new",
}));

vi.mock("@/app/admin/actions", () => ({
  clearSession: (next?: string) => clearSession(next),
}));

const draft: Article = {
  id: "a1",
  title: "Old title",
  slug: "old-title",
  excerpt: null,
  publishedAt: null,
  content: "Old body",
  sourceUrl: null,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function sentRequest(fetchMock: ReturnType<typeof vi.fn<typeof fetch>>) {
  const [url, init] = fetchMock.mock.calls[0];
  return { url: String(url), method: init?.method, body: JSON.parse(String(init?.body)), credentials: init?.credentials };
}

describe("ArticleEditor", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    push.mockClear();
    refresh.mockClear();
    clearSession.mockClear();
  });

  it("shows local errors and does not call the API when required fields are empty", async () => {
    const user = userEvent.setup();
    render(<ArticleEditor />);

    await user.click(screen.getByRole("button", { name: "Save draft" }));

    expect(screen.getByText("Enter a title.")).toBeInTheDocument();
    expect(screen.getByText("Write or paste the article text.")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates a published article with POST and returns to the list", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ ...draft, id: "new" }, 201));
    render(<ArticleEditor />);

    await user.type(screen.getByLabelText("Title"), "Hello World");
    expect(screen.getByText("URL: /articles/hello-world")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: /Content/ }), "## Heading");
    expect(screen.getByRole("region", { name: "Preview" })).toHaveTextContent("Heading");
    await user.click(screen.getByRole("switch"));
    await user.click(screen.getByRole("button", { name: "Save and publish" }));

    expect(sentRequest(fetchMock)).toEqual({
      url: "http://localhost:5000/api/admin/articles",
      method: "POST",
      credentials: "include",
      body: { title: "Hello World", content: "## Heading", excerpt: "", sourceUrl: "", published: true },
    });
    expect(push).toHaveBeenCalledWith("/admin/articles");
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Saved" })).toBeDisabled();
  });

  it("saves an existing article with PATCH and keeps its slug", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse(draft));
    render(<ArticleEditor article={draft} />);

    const title = screen.getByLabelText("Title");
    await user.clear(title);
    await user.type(title, "New title");
    expect(screen.getByText("URL: /articles/old-title")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save draft" }));

    const request = sentRequest(fetchMock);
    expect(request.url).toBe("http://localhost:5000/api/admin/articles/a1");
    expect(request.method).toBe("PATCH");
    expect(request.body).toMatchObject({ title: "New title", content: "Old body", published: false });
  });

  it("shows API field errors on the fields and stays on the page", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(
      jsonResponse({ message: "Invalid input", errors: { fieldErrors: { sourceUrl: ["Enter a full link starting with https://"] } } }, 400),
    );
    render(<ArticleEditor article={draft} />);

    await user.click(screen.getByRole("button", { name: "Save draft" }));

    expect(await screen.findByText("Enter a full link starting with https://")).toBeInTheDocument();
    expect(screen.getByLabelText("Source URL")).toHaveAttribute("aria-invalid", "true");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Save draft" })).toBeEnabled();
  });

  it("explains a deleted article, a rate limit and a network failure", async () => {
    const user = userEvent.setup();
    render(<ArticleEditor article={draft} />);
    const save = screen.getByRole("button", { name: "Save draft" });

    fetchMock.mockResolvedValueOnce(jsonResponse({ message: "Article not found" }, 404));
    await user.click(save);
    expect(await screen.findByRole("alert")).toHaveTextContent("This article no longer exists");

    fetchMock.mockResolvedValueOnce(jsonResponse({ message: "Too many" }, 429));
    await user.click(save);
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests");

    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await user.click(save);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the server");
    expect(push).not.toHaveBeenCalled();
  });

  it("signs out when the session has ended", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));
    render(<ArticleEditor article={draft} />);

    await user.click(screen.getByRole("button", { name: "Save draft" }));

    expect(clearSession).toHaveBeenCalledWith("/admin/articles/new");
    expect(push).not.toHaveBeenCalled();
  });

  it("loads a .md file into the editor and suggests a title", async () => {
    const user = userEvent.setup();
    render(<ArticleEditor />);

    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(input, new File(["# From file"], "my-first_post.md", { type: "text/markdown" }));

    expect(await screen.findByDisplayValue("# From file")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("my first post");
  });

  it("rejects files that are not markdown or are too large", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<ArticleEditor />);
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;

    await user.upload(input, new File(["x"], "photo.png", { type: "image/png" }));
    expect(screen.getByText("Choose a .md, .markdown or .txt file.")).toBeInTheDocument();

    const big = new File(["x"], "big.md", { type: "text/markdown" });
    Object.defineProperty(big, "size", { value: 2 * 1024 * 1024 });
    await user.upload(input, big);
    expect(screen.getByText("That file is too large. Keep it under 1 MB.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Content/ })).toHaveValue("");
  });
});
