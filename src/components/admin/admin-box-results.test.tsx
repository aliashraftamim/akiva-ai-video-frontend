import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminBoxResults } from "./admin-box-results";

const cookieValue = vi.fn<() => string | undefined>();

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieValue() ? { value: cookieValue() } : undefined) }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/boxes",
}));

vi.mock("@/app/admin/actions", () => ({ clearSession: vi.fn() }));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function renderResults(searchParams: Record<string, string> = {}) {
  render(await AdminBoxResults({ searchParams: Promise.resolve(searchParams) }));
}

describe("AdminBoxResults", () => {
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

  it("requests the tab, search and page from the URL with the session cookie", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ page: 2, pageSize: 50, total: 0, counts: { PENDING: 0, APPROVED: 0, REJECTED: 0 }, items: [] }),
    );

    await renderResults({ status: "APPROVED", q: " alp ", page: "2" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://localhost:5000/api/admin/boxes?status=APPROVED&q=alp&page=2&pageSize=50");
    expect(new Headers(init?.headers).get("cookie")).toBe("apvid_token=token-123");
    expect(screen.getByRole("tab", { name: /Approved/ })).toHaveAttribute("aria-selected", "true");
  });

  it("leaves the status out for the All tab and defaults to Pending", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ page: 1, pageSize: 50, total: 0, counts: { PENDING: 0, APPROVED: 0, REJECTED: 0 }, items: [] }),
    );

    await renderResults({ status: "ALL" });
    await renderResults({ status: "bogus" });

    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:5000/api/admin/boxes?page=1&pageSize=50");
    expect(String(fetchMock.mock.calls[1][0])).toBe(
      "http://localhost:5000/api/admin/boxes?status=PENDING&page=1&pageSize=50",
    );
  });

  it("shows an error with a retry button when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));

    await renderResults();

    expect(screen.getByRole("alert")).toHaveTextContent("The boxes could not be loaded");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("explains an ended session", async () => {
    cookieValue.mockReturnValue(undefined);
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));

    await renderResults();

    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get("cookie")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("Your session has ended.");
  });
});
