import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminBox, AdminBoxPage } from "@/lib/api";
import { BoxModeration } from "./box-moderation";
import type { ModerationParams } from "./box-moderation-params";

const replace = vi.fn();
const refresh = vi.fn();
const clearSession = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  usePathname: () => "/admin/boxes",
}));

vi.mock("@/app/admin/actions", () => ({
  clearSession: (next?: string) => clearSession(next),
}));

const alpha: AdminBox = {
  id: "1",
  name: "Alpha",
  slug: "alpha",
  tagline: null,
  description: null,
  accentColor: null,
  highlights: [],
  ctaLabel: null,
  bannerUrl: "/uploads/banners/a.webp",
  clickCount: 0,
  websiteUrl: "https://alpha.ai/",
  status: "PENDING",
  createdAt: "2026-11-17T10:00:00.000Z",
};
const beta: AdminBox = { ...alpha, id: "2", name: "Beta", slug: "beta", websiteUrl: "https://beta.ai", status: "APPROVED", clickCount: 50 };

function page(items: AdminBox[], extra: Partial<AdminBoxPage> = {}): AdminBoxPage {
  return {
    page: 1,
    pageSize: 50,
    total: items.length,
    counts: { PENDING: 1, APPROVED: 1, REJECTED: 0 },
    items,
    ...extra,
  };
}

const pendingTab: ModerationParams = { status: "PENDING", q: "", page: 1 };
const approvedTab: ModerationParams = { status: "APPROVED", q: "", page: 1 };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("BoxModeration", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    fetchMock.mockReset();
    replace.mockClear();
    refresh.mockClear();
    clearSession.mockClear();
  });

  it("shows the tab sizes from the API and the banner from the upload URL", () => {
    render(<BoxModeration result={page([alpha])} params={pendingTab} />);

    expect(screen.getByRole("tab", { name: /^Pending\s*1$/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /^All\s*2$/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "alpha.ai" })).toHaveAttribute("href", "https://alpha.ai/");
    expect(document.querySelector("img")).toHaveAttribute("src", "http://localhost:5000/uploads/banners/a.webp");
    expect(screen.getByText(/Submitted November 17, 2026/)).toBeInTheDocument();
  });

  it("approves in one click with PATCH, removes the box from the queue and refreshes", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...alpha, status: "APPROVED" }));
    render(<BoxModeration result={page([alpha])} params={pendingTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Approve Alpha" }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("/api/v1/admin/boxes/1");
    expect(init).toMatchObject({ method: "PATCH", credentials: "include", body: JSON.stringify({ status: "APPROVED" }) });
    expect(screen.queryByText("Alpha")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Alpha approved.");
    expect(refresh).toHaveBeenCalled();
  });

  it("keeps a rejected box in the All tab with its new status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...alpha, status: "REJECTED" }));
    render(<BoxModeration result={page([alpha])} params={{ ...pendingTab, status: "ALL" }} />);

    await userEvent.click(screen.getByRole("button", { name: "Reject Alpha" }));

    const row = screen.getByRole("listitem");
    expect(within(row).getByText("Alpha")).toBeInTheDocument();
    expect(within(row).getByText("Rejected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reject Alpha" })).toBeNull();
  });

  it("asks before deleting a box, then sends DELETE", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    render(<BoxModeration result={page([beta])} params={approvedTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Delete Beta" }));
    expect(fetchMock).not.toHaveBeenCalled();

    const row = screen.getByText("Delete Beta?").parentElement!;
    await userEvent.click(within(row).getByRole("button", { name: "Delete" }));

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
    expect(screen.queryByText("Beta")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Beta deleted.");
  });

  it("shows an error and keeps the box when the API fails", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Internal server error" }, 500));
    render(<BoxModeration result={page([alpha])} params={pendingTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Approve Alpha" }));

    expect(screen.getByRole("alert")).toHaveTextContent("The server could not save the change.");
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes the list when the box was already deleted", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Box not found" }, 404));
    render(<BoxModeration result={page([alpha])} params={pendingTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Reject Alpha" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Alpha no longer exists.");
    expect(refresh).toHaveBeenCalled();
  });

  it("signs out when the session has ended", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: "Unauthorized" }, 401));
    render(<BoxModeration result={page([alpha])} params={pendingTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Approve Alpha" }));

    expect(clearSession).toHaveBeenCalledWith("/admin/boxes");
  });

  it("checks the link before saving an edit", async () => {
    render(<BoxModeration result={page([beta])} params={approvedTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Edit Beta" }));
    const url = screen.getByLabelText("Website URL");
    await userEvent.clear(url);
    await userEvent.type(url, "ftp://beta.ai");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Enter a full link starting with https://")).toBeInTheDocument();
    expect(url).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves an edit and shows the API's field errors", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          { message: "Validation failed", errors: { fieldErrors: { name: ["Keep the name under 80 characters."] } } },
          400,
        ),
      )
      .mockResolvedValueOnce(jsonResponse({ ...beta, name: "Beta Studio" }));
    render(<BoxModeration result={page([beta])} params={approvedTab} />);

    await userEvent.click(screen.getByRole("button", { name: "Edit Beta" }));
    const name = screen.getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "  Beta Studio ");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Keep the name under 80 characters.")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][1]?.body).toBe(
      JSON.stringify({ name: "Beta Studio", websiteUrl: "https://beta.ai", tagline: "", description: "" }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Beta Studio")).toBeInTheDocument();
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Beta Studio saved.");
  });

  it("shows the owner's tagline and description and saves edits to them", async () => {
    const withText = { ...beta, tagline: "Fast clips", description: "Prompt in, video out." };
    fetchMock.mockResolvedValueOnce(jsonResponse({ ...withText, tagline: "Faster clips", description: null }));
    render(<BoxModeration result={page([withText])} params={approvedTab} />);

    expect(screen.getByText("Fast clips")).toBeInTheDocument();
    expect(screen.getByText("Prompt in, video out.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Edit Beta" }));
    const tagline = screen.getByLabelText(/Tagline/);
    await userEvent.clear(tagline);
    await userEvent.type(tagline, "Faster   clips ");
    await userEvent.clear(screen.getByLabelText(/Description/));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(fetchMock.mock.calls[0][1]?.body).toBe(
      JSON.stringify({ name: "Beta", websiteUrl: "https://beta.ai", tagline: "Faster clips", description: "" }),
    );
    expect(screen.getByText("Faster clips")).toBeInTheDocument();
    expect(screen.queryByText("Prompt in, video out.")).toBeNull();
  });

  it("switches tabs through the URL and starts on page 1", async () => {
    render(<BoxModeration result={page([alpha])} params={{ ...pendingTab, q: "al", page: 2 }} />);

    await userEvent.click(screen.getByRole("tab", { name: /Approved/ }));

    expect(replace).toHaveBeenCalledWith("/admin/boxes?status=APPROVED&q=al", { scroll: false });
  });

  it("searches after typing stops", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<BoxModeration result={page([alpha])} params={pendingTab} />);

    await userEvent.type(screen.getByRole("searchbox", { name: "Search boxes" }), " frame ");
    expect(replace).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(300));

    expect(replace).toHaveBeenCalledWith("/admin/boxes?q=frame", { scroll: false });
  });

  it.each([
    [pendingTab, "The queue is empty. New submissions appear here."],
    [approvedTab, "No boxes with this status."],
    [{ ...pendingTab, q: "zzz" }, "No boxes match “zzz”."],
  ])("shows the empty state for %o", (params, message) => {
    render(<BoxModeration result={page([], { counts: { PENDING: 0, APPROVED: 0, REJECTED: 0 } })} params={params} />);

    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it("links to the first page when the page is past the end", () => {
    render(<BoxModeration result={page([], { page: 9, total: 3 })} params={{ ...pendingTab, page: 9 }} />);

    expect(screen.getByRole("link", { name: "Go to the first page" })).toHaveAttribute("href", "/admin/boxes");
  });

  it("paginates with links that keep the tab and search", () => {
    render(
      <BoxModeration
        result={page([beta], { page: 2, total: 120 })}
        params={{ status: "APPROVED", q: "b", page: 2 }}
      />,
    );

    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/admin/boxes?status=APPROVED&q=b");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/admin/boxes?status=APPROVED&q=b&page=3");
  });
});
