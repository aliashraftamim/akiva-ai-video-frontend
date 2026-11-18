import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "./site-header";

const pathname = vi.hoisted(() => ({ current: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));
vi.mock("@/lib/api", () => ({ api: { me: () => Promise.reject(new Error("401")) } }));

describe("SiteHeader", () => {
  afterEach(() => {
    pathname.current = "/";
  });

  it("marks Home as the current page only on /", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Articles" })).not.toHaveAttribute("aria-current");
  });

  it("marks Articles as current on an article detail page", () => {
    pathname.current = "/articles/some-slug";
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Articles" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });
});
