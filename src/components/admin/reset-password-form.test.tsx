import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { ResetPasswordForm } from "./reset-password-form";

const resetPassword = vi.hoisted(() => vi.fn());
const replace = vi.fn();
let search = new URLSearchParams("token=abc123");

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, resetPassword } };
});

vi.mock("next/navigation", () => ({
  useSearchParams: () => search,
}));

const goodPassword = "a-long-new-password";

function submit(password = goodPassword, confirm = password) {
  render(<ResetPasswordForm />);
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: confirm } });
  fireEvent.click(screen.getByRole("button", { name: "Set new password" }));
}

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    vi.stubGlobal("location", { replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetPassword.mockReset();
    replace.mockClear();
    search = new URLSearchParams("token=abc123");
  });

  it("explains a link without a token and offers a new one", () => {
    search = new URLSearchParams();
    render(<ResetPasswordForm />);

    expect(screen.getByRole("alert")).toHaveTextContent("This reset link is incomplete.");
    expect(screen.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
      "href",
      "/admin/forgot-password",
    );
  });

  it.each([
    ["short", "short", "Use at least 12 characters."],
    [goodPassword, "something-else-123", "The passwords do not match."],
  ])("checks %j / %j before calling the API", (password, confirm, message) => {
    submit(password, confirm);

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("sends the token and password, then opens the login page with a notice", async () => {
    resetPassword.mockResolvedValue(undefined);
    submit();

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/login?reset=1"));
    expect(resetPassword).toHaveBeenCalledWith({ token: "abc123", password: goodPassword });
  });

  it("shows an invalid link state when the API rejects the token", async () => {
    resetPassword.mockRejectedValue(new ApiError(400, "This reset link is invalid or has expired."));
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("This reset link is invalid, already used or expired.");
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("puts the API's password error on the field", async () => {
    resetPassword.mockRejectedValue(
      new ApiError(400, "Validation failed", { formErrors: [], fieldErrors: { password: ["Use at most 72 bytes."] } }),
    );
    submit();

    expect(await screen.findByText("Use at most 72 bytes.")).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    [new ApiError(429, "Too many"), "Too many attempts. Wait 15 minutes and try again."],
    [new ApiError(0, "Could not reach the server."), "Could not reach the server."],
    [new ApiError(500, "Boom"), "The server could not reset your password. Try again in a moment."],
  ])("shows an error for %s", async (error, message) => {
    resetPassword.mockRejectedValue(error);
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Set new password" })).toBeEnabled();
  });
});
