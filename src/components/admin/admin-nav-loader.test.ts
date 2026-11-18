import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPendingCount } from "./admin-nav-loader";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "token-123" }) }),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("loadPendingCount", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => vi.stubGlobal("fetch", fetchMock));

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("returns the number of pending boxes", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ page: 1, pageSize: 1, total: 7, counts: { PENDING: 7, APPROVED: 2, REJECTED: 0 }, items: [] }),
    );

    expect(await loadPendingCount()).toBe(7);
    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:5000/api/admin/boxes?status=PENDING&pageSize=1");
  });

  it("returns 0 when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));

    expect(await loadPendingCount()).toBe(0);
  });
});
