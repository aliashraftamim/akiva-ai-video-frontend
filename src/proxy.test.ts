// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

function run(path: string, cookie?: string, extra: Record<string, string> = {}) {
  const headers = { ...extra, ...(cookie ? { cookie } : {}) };
  return proxy(new NextRequest(new URL(path, "http://localhost:3000"), { headers }));
}

describe("proxy", () => {
  it("sends a visitor without a session to login, keeping the page as next", () => {
    const response = run("/admin/boxes?status=PENDING");
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/admin/login");
    expect(location.searchParams.get("next")).toBe("/admin/boxes?status=PENDING");
  });

  it("lets a visitor without a session open the login page", () => {
    expect(run("/admin/login").headers.get("location")).toBeNull();
  });

  it("lets anyone open the forgot and reset password pages", () => {
    for (const path of ["/admin/forgot-password", "/admin/reset-password?token=abc"]) {
      expect(run(path).headers.get("location")).toBeNull();
      expect(run(path, "apvid_token=jwt").headers.get("location")).toBeNull();
    }
  });

  it("lets a signed-in admin through and away from the login page", () => {
    expect(run("/admin/stats", "apvid_token=jwt").headers.get("location")).toBeNull();
    expect(run("/admin/login", "apvid_token=jwt").headers.get("location")).toBe(
      "http://localhost:3000/admin",
    );
  });

  it("treats an empty session cookie as signed out", () => {
    expect(run("/admin/login", "apvid_token=").headers.get("location")).toBeNull();
    expect(new URL(run("/admin", "apvid_token=").headers.get("location")!).pathname).toBe("/admin/login");
  });

  it("lets a server action through without a session, so logout can finish", () => {
    expect(run("/admin", undefined, { "next-action": "abc123" }).headers.get("location")).toBeNull();
  });
});
