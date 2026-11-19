import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { ChangePasswordForm } from "./change-password-form";

const changePassword = vi.hoisted(() => vi.fn());
const clearSession = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, changePassword } };
});
vi.mock("@/app/admin/actions", () => ({ clearSession }));

const current = "the-current-password";
const next = "a-long-new-password";

function submit(values: { current?: string; next?: string; confirm?: string } = {}) {
  render(<ChangePasswordForm />);
  fireEvent.change(screen.getByLabelText("Current password"), { target: { value: values.current ?? current } });
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: values.next ?? next } });
  fireEvent.change(screen.getByLabelText("Confirm new password"), {
    target: { value: values.confirm ?? values.next ?? next },
  });
  fireEvent.click(screen.getByRole("button", { name: "Change password" }));
}

const replace = vi.fn();

describe("ChangePasswordForm", () => {
  beforeEach(() => {
    vi.stubGlobal("location", { replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    changePassword.mockReset();
    clearSession.mockReset();
    replace.mockClear();
  });

  it("checks every field before calling the API", () => {
    submit({ current: "", next: "short", confirm: "other" });

    expect(screen.getByText("Enter your current password.")).toBeInTheDocument();
    expect(screen.getByText("Use at least 12 characters.")).toBeInTheDocument();
    expect(screen.getByText("The passwords do not match.")).toBeInTheDocument();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("changes the password, then opens the login page with a notice", async () => {
    changePassword.mockResolvedValue(undefined);
    submit();

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/login?reset=1"));
    expect(changePassword).toHaveBeenCalledWith({ currentPassword: current, newPassword: next });
    expect(clearSession).not.toHaveBeenCalled();
  });

  it("puts the API's field errors on the fields", async () => {
    changePassword.mockRejectedValue(
      new ApiError(400, "Validation failed", {
        formErrors: [],
        fieldErrors: { currentPassword: ["Current password is incorrect."] },
      }),
    );
    submit();

    expect(await screen.findByText("Current password is incorrect.")).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toHaveAttribute("aria-invalid", "true");
    expect(replace).not.toHaveBeenCalled();
  });

  it("signs out when the session has expired", async () => {
    changePassword.mockRejectedValue(new ApiError(401, "Session is invalid or has expired"));
    submit();

    await waitFor(() => expect(clearSession).toHaveBeenCalledWith("/admin/account"));
  });

  it.each([
    [new ApiError(429, "Too many"), "Too many attempts. Wait 15 minutes and try again."],
    [new ApiError(0, "Could not reach the server."), "Could not reach the server."],
    [new ApiError(500, "Boom"), "The server could not change your password. Try again in a moment."],
  ])("shows an error for %s", async (error, message) => {
    changePassword.mockRejectedValue(error);
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Change password" })).toBeEnabled();
  });
});
