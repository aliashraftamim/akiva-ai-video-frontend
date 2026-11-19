import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { LoginForm } from "./login-form";

const login = vi.hoisted(() => vi.fn());
const replace = vi.fn();
let search = new URLSearchParams();

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, login } };
});

vi.mock("next/navigation", () => ({
  useSearchParams: () => search,
}));

function signIn(email = "admin@example.com", password = "correct horse battery") {
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.stubGlobal("location", { replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    login.mockReset();
    replace.mockClear();
    search = new URLSearchParams();
  });

  it("links to the forgot password page", () => {
    render(<LoginForm />);
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/admin/forgot-password");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("confirms a password reset when sent back from the reset page", () => {
    search = new URLSearchParams("reset=1");
    render(<LoginForm />);
    expect(screen.getByRole("status")).toHaveTextContent("Password updated. Sign in with your new password.");
  });

  it("asks for both fields without calling the API", () => {
    signIn("  ", "");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your email and password.");
    expect(login).not.toHaveBeenCalled();
  });

  it("logs in with the trimmed email and goes to the requested admin page", async () => {
    search = new URLSearchParams("next=/admin/boxes?status=PENDING");
    login.mockResolvedValue({ id: "a1", email: "admin@example.com" });
    signIn(" admin@example.com ");

    expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/boxes?status=PENDING"));
    expect(login).toHaveBeenCalledWith({
      email: "admin@example.com",
      password: "correct horse battery",
    });
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("ignores an unsafe next target", async () => {
    search = new URLSearchParams("next=https://evil.example/admin");
    login.mockResolvedValue({ id: "a1", email: "admin@example.com" });
    signIn();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin"));
  });

  it.each([
    [new ApiError(401, "Invalid email or password"), "Wrong email or password."],
    [new ApiError(400, "Validation failed"), "Wrong email or password."],
    [new ApiError(429, "Too many"), "Too many failed attempts. Wait 15 minutes and try again."],
    [new ApiError(0, "Could not reach the server."), "Could not reach the server."],
    [new ApiError(500, "Boom"), "The server could not sign you in. Try again in a moment."],
  ])("shows an error and stays on the page for %s", async (error, message) => {
    login.mockRejectedValue(error);
    signIn();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
  });
});
