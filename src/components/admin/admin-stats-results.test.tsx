import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminStats } from "@/lib/api";
import { AdminStatsResults, clickShare } from "./admin-stats-results";

const cookieValue = vi.fn<() => string | undefined>();

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieValue() ? { value: cookieValue() } : undefined) }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function statsBody(overrides: Partial<AdminStats> = {}): AdminStats {
  return {
    totals: { boxes: 12, approved: 9, pending: 2, articles: 4, clicks: 400 },
    topBoxes: [
      { id: "b1", name: "Alpha Video", slug: "alpha-video", tagline: null, description: null, accentColor: null, highlights: [], ctaLabel: null, bannerUrl: "/uploads/banners/a.webp", clickCount: 300 },
      { id: "b2", name: "Beta Reels", slug: "beta-reels", tagline: null, description: null, accentColor: null, highlights: [], ctaLabel: null, bannerUrl: "/uploads/banners/b.webp", clickCount: 100 },
    ],
    clicksPerDay: Array.from({ length: 30 }, (_, index) => ({
      date: `2026-11-${String(index + 1).padStart(2, "0")}`,
      count: index === 29 ? 5 : 0,
    })),
    ...overrides,
  };
}

describe("clickShare", () => {
  it("formats the share with one decimal", () => {
    expect(clickShare(1, 3)).toBe("33.3%");
    expect(clickShare(300, 400)).toBe("75.0%");
  });

  it("returns 0% instead of NaN when there are no clicks", () => {
    expect(clickShare(0, 0)).toBe("0%");
  });
});

describe("AdminStatsResults", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    cookieValue.mockReturnValue("token-123");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("loads the stats with the session cookie and ranks the top boxes", async () => {
    fetchMock.mockResolvedValue(jsonResponse(statsBody()));

    render(await AdminStatsResults());

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("/api/v1/admin/stats");
    expect(new Headers(init?.headers).get("cookie")).toBe("apvid_token=token-123");

    const ranking = screen.getByRole("region", { name: "Top 2 boxes" });
    expect(ranking).toHaveTextContent("400 clicks all time · 9 boxes in the collection");
    const rows = within(ranking).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("1Alpha Video75.0%300");
    expect(rows[2]).toHaveTextContent("2Beta Reels25.0%100");
    // Banners are decorative (alt=""), so they have no img role.
    expect(rows[1].querySelector("img")).toHaveAttribute(
      "src",
      "http://localhost:5000/uploads/banners/a.webp",
    );

    expect(screen.getByRole("region", { name: "Verified clicks per day" })).toHaveTextContent("5");
  });

  it("shows an empty ranking and chart when nothing has been clicked", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        statsBody({
          totals: { boxes: 0, approved: 0, pending: 0, articles: 0, clicks: 0 },
          topBoxes: [],
          clicksPerDay: statsBody().clicksPerDay.map((day) => ({ ...day, count: 0 })),
        }),
      ),
    );

    render(await AdminStatsResults());

    expect(screen.getByText("No approved boxes yet.")).toBeInTheDocument();
    expect(screen.getByText("No verified clicks in the last 30 days.")).toBeInTheDocument();
  });

  it("shows an error with a retry button when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));

    render(await AdminStatsResults());

    expect(screen.getByRole("alert")).toHaveTextContent("The stats could not be loaded");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("shows the rate-limit message on 429", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Too many requests" }, 429));

    render(await AdminStatsResults());

    expect(screen.getByRole("alert")).toHaveTextContent("Too many requests right now.");
  });

  it("explains an ended session", async () => {
    cookieValue.mockReturnValue(undefined);
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));

    render(await AdminStatsResults());

    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("cookie")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("Your session has ended.");
  });
});
