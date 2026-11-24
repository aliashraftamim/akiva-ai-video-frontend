import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Paged, PublicBox } from "@/lib/api";
import {
  BoxDirectory,
  BoxDirectorySkeleton,
  directoryHref,
  parseDirectoryParams,
} from "./box-directory";

const box = (id: string, name: string, clickCount: number): PublicBox => ({
  id,
  name,
  slug: name.toLowerCase(),
  tagline: null,
  description: null,
  accentColor: null,
  highlights: [],
  ctaLabel: null,
  bannerUrl: `/uploads/${id}.webp`,
  clickCount,
});

const paged = (items: PublicBox[], overrides: Partial<Paged<PublicBox>> = {}): Paged<PublicBox> => ({
  page: 1,
  pageSize: 24,
  total: items.length,
  items,
  ...overrides,
});

describe("parseDirectoryParams", () => {
  it("reads a trimmed query and a positive page", () => {
    expect(parseDirectoryParams({ q: "  sora ", page: "3" })).toEqual({ q: "sora", page: 3 });
  });

  it("falls back to page 1 for invalid pages and uses the first repeated value", () => {
    for (const page of ["0", "-2", "abc", "1.5", "", "99999999999999999999"]) {
      expect(parseDirectoryParams({ page }).page).toBe(1);
    }
    expect(parseDirectoryParams({ q: ["a", "b"], page: ["2", "5"] })).toEqual({ q: "a", page: 2 });
  });

  it("caps the query at the API's 100-character limit", () => {
    expect(parseDirectoryParams({ q: "x".repeat(150) }).q).toHaveLength(100);
  });
});

describe("directoryHref", () => {
  it("leaves defaults out of the URL", () => {
    expect(directoryHref({ q: "", page: 1 })).toBe("/");
    expect(directoryHref({ q: "a b&c", page: 2 })).toBe("/?q=a+b%26c&page=2");
  });
});

describe("BoxDirectory", () => {
  it("renders ranked boxes that open the click-tracking link in a new tab", () => {
    render(<BoxDirectory result={paged([box("b1", "Alpha", 1200), box("b2", "Beta", 5)])} q="" />);

    expect(screen.getByRole("heading", { name: /^The collection\s*·\s*2 boxes$/ })).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "#1 Alpha, 1,200 clicks, opens its site in a new tab" });
    expect(link).toHaveAttribute("href", "http://localhost:5000/api/v1/go/b1");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
    expect(within(link).getByText("#1")).toBeInTheDocument();
    expect(link.querySelector("img")).toHaveAttribute("src", "http://localhost:5000/uploads/b1.webp");
    expect(screen.getByRole("link", { name: /^#2 Beta/ })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Pages" })).toBeNull();
  });

  it("continues the rank on later pages and links between pages", () => {
    render(
      <BoxDirectory
        result={paged([box("b25", "Later", 3)], { page: 2, pageSize: 24, total: 49 })}
        q=""
      />,
    );

    expect(screen.getByRole("link", { name: /^#25 Later/ })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pages" });
    expect(within(nav).getByText("Page 2 of 3")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Previous" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Next" })).toHaveAttribute("href", "/?page=3");
  });

  it("hides ranks while searching and keeps the query in page links", () => {
    render(
      <BoxDirectory result={paged([box("b9", "Gamma", 7)], { total: 30 })} q="gam" />,
    );

    const link = screen.getByRole("link", { name: /^Gamma, 7 clicks/ });
    expect(within(link).queryByText(/^#/)).toBeNull();
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/?q=gam&page=2");
  });

  it("shows an empty collection with an Add Your Box link", () => {
    render(<BoxDirectory result={paged([])} q="" />);

    expect(screen.getByText("The collection is empty for now")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add Your Box" })).toHaveAttribute("href", "/submit");
  });

  it("shows a no-match state for a search without results", () => {
    render(<BoxDirectory result={paged([])} q="zzz" />);

    expect(screen.getByText("No boxes match “zzz”")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /0 boxes/ })).toBeInTheDocument();
  });

  it("offers the first page when the page number is past the end", () => {
    render(<BoxDirectory result={paged([], { page: 9, total: 30 })} q="" />);

    expect(screen.getByText("This page is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the first page" })).toHaveAttribute("href", "/");
  });
});

describe("BoxDirectorySkeleton", () => {
  it("announces loading and renders placeholder cards", () => {
    render(<BoxDirectorySkeleton count={4} />);

    const status = screen.getByRole("status", { name: "Loading the collection" });
    expect(status.querySelectorAll("li")).toHaveLength(4);
  });
});
