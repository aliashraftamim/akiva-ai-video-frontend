import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminBox } from "@/lib/mock-admin";
import { BoxModeration } from "./box-moderation";

let search = new URLSearchParams();
const replace = vi.fn((url: string) => {
  search = new URLSearchParams(url.split("?")[1]);
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/admin/boxes",
  useSearchParams: () => search,
}));

const banner = { bg: "#000", fg: "#fff", accent: "#888" };
const boxes: AdminBox[] = [
  { id: "1", name: "Alpha", domain: "alpha.ai", url: "https://alpha.ai", clickCount: 0, banner, status: "PENDING", createdAt: "2026-11-17" },
  { id: "2", name: "Beta", domain: "beta.ai", url: "https://beta.ai", clickCount: 50, banner, status: "APPROVED", createdAt: "2026-11-01" },
];

describe("BoxModeration", () => {
  beforeEach(() => {
    search = new URLSearchParams();
    replace.mockClear();
  });

  it("shows the pending queue first and approves in one click", async () => {
    render(<BoxModeration initialBoxes={boxes} />);

    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Beta")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Approve Alpha" }));

    expect(screen.getByText("The queue is empty. New submissions appear here.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Alpha approved.");
  });

  it("asks before deleting a box", async () => {
    search = new URLSearchParams("status=APPROVED");
    render(<BoxModeration initialBoxes={boxes} />);

    await userEvent.click(screen.getByRole("button", { name: "Delete Beta" }));
    expect(screen.getByText("Beta")).toBeInTheDocument();

    const row = screen.getByText("Delete Beta?").parentElement!;
    await userEvent.click(within(row).getByRole("button", { name: "Delete" }));
    expect(screen.queryByText("Beta")).toBeNull();
  });

  it("rejects an invalid URL when editing", async () => {
    search = new URLSearchParams("status=APPROVED");
    render(<BoxModeration initialBoxes={boxes} />);

    await userEvent.click(screen.getByRole("button", { name: "Edit Beta" }));
    const url = screen.getByLabelText("Website URL");
    await userEvent.clear(url);
    await userEvent.type(url, "ftp://beta.ai");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("alert")).toHaveTextContent("https://");
  });
});
