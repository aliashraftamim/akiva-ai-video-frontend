import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { ForgotPasswordForm } from "./forgot-password-form";

const forgotPassword = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, forgotPassword } };
});

function submit(email: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
}

describe("ForgotPasswordForm", () => {
  afterEach(() => forgotPassword.mockReset());

  it("asks for an email without calling the API", () => {
    render(<ForgotPasswordForm />);
    submit("   ");

    expect(screen.getByRole("alert")).toHaveTextContent("Enter your email.");
    expect(forgotPassword).not.toHaveBeenCalled();
  });

  it("sends the trimmed email and shows a neutral confirmation", async () => {
    forgotPassword.mockResolvedValue({ message: "ok" });
    render(<ForgotPasswordForm />);
    submit(" admin@example.com ");

    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "If admin@example.com is the admin email, a reset link is on its way.",
    );
    expect(forgotPassword).toHaveBeenCalledWith({ email: "admin@example.com" });
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/admin/login");

    fireEvent.click(screen.getByRole("button", { name: "try again" }));
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  it.each([
    [new ApiError(400, "Validation failed"), "Enter a valid email address."],
    [new ApiError(429, "Too many"), "Too many reset requests. Wait 15 minutes and try again."],
    [new ApiError(0, "Could not reach the server."), "Could not reach the server."],
    [new ApiError(500, "Boom"), "The server could not send the link. Try again in a moment."],
  ])("shows an error for %s", async (error, message) => {
    forgotPassword.mockRejectedValue(error);
    render(<ForgotPasswordForm />);
    submit("admin@example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeEnabled();
  });
});
