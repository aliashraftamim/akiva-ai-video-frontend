import { describe, expect, it } from "vitest";
import { safeAdminPath } from "./admin-session";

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
