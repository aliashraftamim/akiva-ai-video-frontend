import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NavLinks } from "./admin-nav";

describe("NavLinks", () => {
  it("marks the section of the current path, including nested pages", () => {
    render(<NavLinks pathname="/admin/articles/abc" pendingCount={3} />);

    expect(screen.getByRole("link", { name: "Articles" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: /^Boxes\s*3\s*pending$/ })).toBeInTheDocument();
  });

  it("links to the account page for changing the password", () => {
    render(<NavLinks pathname="/admin/account" pendingCount={0} />);

    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute("aria-current", "page");
  });

  it("marks nothing while the path is unknown", () => {
    render(<NavLinks pathname={null} pendingCount={0} />);

    for (const link of screen.getAllByRole("link")) expect(link).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Boxes" })).toBeInTheDocument();
  });
});
