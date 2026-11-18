import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { loginErrorMessage, loginPath, safeAdminPath } from "./admin-session";

describe("safeAdminPath", () => {
  it("keeps admin paths", () => {
    expect(safeAdminPath("/admin/boxes?status=PENDING")).toBe("/admin/boxes?status=PENDING");
  });

  it("falls back to /admin for missing, external or login targets", () => {
    expect(safeAdminPath(null)).toBe("/admin");
    expect(safeAdminPath("https://evil.example/admin")).toBe("/admin");
    expect(safeAdminPath("//evil.example")).toBe("/admin");
    expect(safeAdminPath("/admin/login")).toBe("/admin");
  });
});

describe("loginPath", () => {
  it("adds an encoded next target for admin pages other than the dashboard", () => {
    expect(loginPath("/admin/boxes?status=PENDING")).toBe(
      "/admin/login?next=%2Fadmin%2Fboxes%3Fstatus%3DPENDING",
    );
  });

  it("drops next for the dashboard and unsafe targets", () => {
    expect(loginPath()).toBe("/admin/login");
    expect(loginPath("/admin")).toBe("/admin/login");
    expect(loginPath("https://evil.example")).toBe("/admin/login");
  });
});

describe("loginErrorMessage", () => {
  it("does not reveal which credential was wrong", () => {
    expect(loginErrorMessage(new ApiError(401, "Invalid email or password"))).toBe(
      "Wrong email or password.",
    );
  });

  it("falls back for unknown errors", () => {
    expect(loginErrorMessage(new Error("x"))).toBe("Something went wrong. Try again.");
  });
});
