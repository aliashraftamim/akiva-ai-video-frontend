import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminPortalLink } from "./admin-portal-link";

const me = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", () => ({ api: { me } }));

describe("AdminPortalLink", () => {
  afterEach(() => {
    me.mockReset();
  });

  it("links to /admin when the admin session is valid", async () => {
    me.mockResolvedValue({ id: "a1", email: "admin@example.com" });
    render(<AdminPortalLink />);

    expect(await screen.findByRole("link", { name: "Admin portal" })).toHaveAttribute("href", "/admin");
  });

  it("stays hidden for a visitor", async () => {
    me.mockRejectedValue(new Error("401"));
    render(<AdminPortalLink />);

    await waitFor(() => expect(me).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: "Admin portal" })).not.toBeInTheDocument();
  });
});
