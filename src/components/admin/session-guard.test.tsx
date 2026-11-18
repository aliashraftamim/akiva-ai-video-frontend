import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { SessionGuard } from "./session-guard";

const me = vi.hoisted(() => vi.fn());
const clearSession = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, me } };
});
vi.mock("@/app/admin/actions", () => ({ clearSession }));

describe("SessionGuard", () => {
  afterEach(() => {
    me.mockReset();
    clearSession.mockReset();
    window.history.replaceState(null, "", "/");
  });

  it("does nothing while the session is valid", async () => {
    me.mockResolvedValue({ id: "a1", email: "admin@example.com" });
    render(<SessionGuard />);
    await waitFor(() => expect(me).toHaveBeenCalledOnce());
    expect(clearSession).not.toHaveBeenCalled();
  });

  it("signs out and keeps the current page as the return target on a 401", async () => {
    window.history.replaceState(null, "", "/admin/boxes?status=PENDING");
    me.mockRejectedValue(new ApiError(401, "Not logged in"));
    render(<SessionGuard />);
    await waitFor(() => expect(clearSession).toHaveBeenCalledWith("/admin/boxes?status=PENDING"));
  });

  it("keeps the session when the API is unreachable or fails", async () => {
    me.mockRejectedValueOnce(new ApiError(0, "Could not reach the server."));
    const { unmount } = render(<SessionGuard />);
    await waitFor(() => expect(me).toHaveBeenCalledOnce());
    unmount();

    me.mockRejectedValueOnce(new ApiError(500, "Boom"));
    render(<SessionGuard />);
    await waitFor(() => expect(me).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(clearSession).not.toHaveBeenCalled();
  });
});
