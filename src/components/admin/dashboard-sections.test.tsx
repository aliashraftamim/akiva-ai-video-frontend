import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminBox, AdminStats } from "@/lib/api";
import { DashboardQueue, DashboardTiles } from "./dashboard-sections";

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

const stats: AdminStats = {
  totals: { boxes: 1500, approved: 1200, pending: 3, articles: 7, clicks: 99_999 },
  topBoxes: [],
  clicksPerDay: Array.from({ length: 30 }, (_, index) => ({
    date: `2026-11-${String(index + 1).padStart(2, "0")}`,
    count: 100,
  })),
};

function pendingBox(id: string, name: string): AdminBox {
  return {
    id,
    name,
    slug: id,
    tagline: null,
    description: null,
    accentColor: null,
    highlights: [],
    ctaLabel: null,
    bannerUrl: `/uploads/banners/${id}.webp`,
    clickCount: 0,
    websiteUrl: `https://${id}.example.com/`,
    status: "PENDING",
    createdAt: "2026-11-18T10:00:00.000Z",
  };
}

describe("dashboard sections", () => {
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

  describe("DashboardTiles", () => {
    it("shows the live totals and the 30-day click sum", async () => {
      fetchMock.mockResolvedValue(jsonResponse(stats));

      render(await DashboardTiles());

      const [url, init] = fetchMock.mock.calls[0];
      expect(String(url)).toBe("/api/v1/admin/stats");
      expect(new Headers(init?.headers).get("cookie")).toBe("apvid_token=token-123");
      expect(screen.getByRole("link", { name: "Pending review 3" })).toHaveAttribute("href", "/admin/boxes");
      expect(screen.getByRole("link", { name: "Boxes in the collection 1,200" })).toHaveAttribute(
        "href",
        "/admin/boxes?status=APPROVED",
      );
      expect(screen.getByRole("link", { name: "Articles, drafts included 7" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Clicks, last 30 days 3,000" })).toHaveAttribute("href", "/admin/stats");
    });

    it("shows an error instead of the tiles when the API fails", async () => {
      fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));

      render(await DashboardTiles());

      expect(screen.getByRole("alert")).toHaveTextContent("The totals could not be loaded");
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("explains an ended session", async () => {
      fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));

      render(await DashboardTiles());

      expect(screen.getByRole("alert")).toHaveTextContent("Your session has ended.");
    });
  });

  describe("DashboardQueue", () => {
    it("lists the newest pending boxes and how many more wait", async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({
          page: 1,
          pageSize: 5,
          total: 7,
          counts: { PENDING: 7, APPROVED: 0, REJECTED: 0 },
          items: [pendingBox("p1", "Motionmint"), pendingBox("p2", "Promptreel")],
        }),
      );

      render(await DashboardQueue());

      expect(String(fetchMock.mock.calls[0][0])).toBe(
        "/api/v1/admin/boxes?status=PENDING&pageSize=5",
      );
      expect(screen.getByText("Motionmint")).toBeInTheDocument();
      expect(screen.getByText("p1.example.com")).toBeInTheDocument();
      expect(screen.getAllByText("Pending")).toHaveLength(2);
      expect(screen.getByText("5 more in the queue.")).toBeInTheDocument();
    });

    it("shows the empty queue", async () => {
      fetchMock.mockResolvedValue(
        jsonResponse({ page: 1, pageSize: 5, total: 0, counts: { PENDING: 0, APPROVED: 3, REJECTED: 0 }, items: [] }),
      );

      render(await DashboardQueue());

      expect(screen.getByText("The queue is empty. New submissions appear here.")).toBeInTheDocument();
      expect(screen.queryByText(/more in the queue/)).not.toBeInTheDocument();
    });

    it("keeps the queue link but shows an error when the API fails", async () => {
      fetchMock.mockRejectedValue(new TypeError("fetch failed"));

      render(await DashboardQueue());

      expect(screen.getByRole("alert")).toHaveTextContent("The queue could not be loaded");
      expect(screen.getByRole("link", { name: "Open queue" })).toHaveAttribute("href", "/admin/boxes");
    });
  });
});
