import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BoxResults } from "./box-results";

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

async function renderResults(searchParams: Record<string, string> = {}) {
  render(await BoxResults({ searchParams: Promise.resolve(searchParams) }));
}

describe("BoxResults", () => {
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

  it("requests the page and search from the URL and renders the boxes", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        page: 2,
        pageSize: 24,
        total: 25,
        items: [{ id: "b1", name: "Alpha", slug: "alpha", tagline: null, description: null, bannerUrl: "/uploads/a.webp", clickCount: 3 }],
      }),
    );

    await renderResults({ q: " alp ", page: "2" });

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "http://localhost:5000/api/v1/boxes?q=alp&page=2&pageSize=24",
    );
    expect(screen.getByRole("link", { name: /^Alpha, 3 clicks/ })).toBeInTheDocument();
  });

  it("leaves a blank search out of the request", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ page: 1, pageSize: 24, total: 0, items: [] }));

    await renderResults({ q: "   " });

    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:5000/api/v1/boxes?page=1&pageSize=24");
    expect(screen.getByText("The collection is empty for now")).toBeInTheDocument();
  });

  it("shows an error with a retry button when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));

    await renderResults();

    expect(screen.getByRole("alert")).toHaveTextContent("The collection could not be loaded");
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong on our side.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("shows an error when the API cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    await renderResults();

    expect(screen.getByRole("alert")).toHaveTextContent("The collection could not be loaded");
  });

  it("explains a rate limit", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Too many requests" }, 429));

    await renderResults();

    expect(screen.getByRole("alert")).toHaveTextContent("Too many requests right now.");
  });
});
