import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { LogoutButton } from "./logout-button";

const logout = vi.hoisted(() => vi.fn());
const clearSession = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, logout } };
});
vi.mock("@/app/admin/actions", () => ({ clearSession }));

describe("LogoutButton", () => {
  afterEach(() => {
    logout.mockReset();
    clearSession.mockReset();
  });

  it("logs out on the API, then clears the session", async () => {
    logout.mockResolvedValue(undefined);
    render(<LogoutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(screen.getByRole("button", { name: "Logging out…" })).toBeDisabled();
    await waitFor(() => expect(clearSession).toHaveBeenCalledOnce());
    expect(logout).toHaveBeenCalledOnce();
    expect(logout.mock.invocationCallOrder[0]).toBeLessThan(clearSession.mock.invocationCallOrder[0]);
  });

  it("still clears the session when the API call fails", async () => {
    logout.mockRejectedValue(new ApiError(0, "Could not reach the server."));
    render(<LogoutButton />);
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    await waitFor(() => expect(clearSession).toHaveBeenCalledOnce());
  });
});
