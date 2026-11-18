import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "./theme-toggle";
import { ThemeKeeper } from "./theme-keeper";
import { THEME_STORAGE_KEY, themeInitScript } from "@/lib/theme";

const root = document.documentElement;

function mockSystemTheme(dark: boolean) {
  const listeners = new Set<() => void>();
  const media = {
    matches: dark,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal("matchMedia", vi.fn(() => media));
  return {
    change(nextDark: boolean) {
      media.matches = nextDark;
      listeners.forEach((listener) => listener());
    },
  };
}

beforeEach(() => {
  localStorage.clear();
  root.classList.remove("dark");
  root.style.colorScheme = "";
  mockSystemTheme(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ThemeToggle", () => {
  it("switches light → dark → light and saves the choice", async () => {
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(root).toHaveClass("dark");
    expect(root.style.colorScheme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await userEvent.click(await screen.findByRole("button", { name: "Switch to light theme" }));
    expect(root).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("reflects a dark class applied before it mounted", () => {
    root.classList.add("dark");
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  });

  it("still switches when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(root).toHaveClass("dark");
    vi.restoreAllMocks();
  });
});

describe("ThemeKeeper", () => {
  it("re-applies the saved theme after mount", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    render(<ThemeKeeper />);
    expect(root).toHaveClass("dark");
  });

  it("follows the OS theme until the visitor picks one", () => {
    const system = mockSystemTheme(false);
    render(<ThemeKeeper />);
    expect(root).not.toHaveClass("dark");

    system.change(true);
    expect(root).toHaveClass("dark");

    localStorage.setItem(THEME_STORAGE_KEY, "light");
    root.classList.remove("dark");
    system.change(true);
    expect(root).not.toHaveClass("dark");
  });

  it("ignores an invalid stored value", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "purple");
    mockSystemTheme(true);
    render(<ThemeKeeper />);
    expect(root).toHaveClass("dark");
  });
});

describe("themeInitScript", () => {
  it.each([
    ["dark", false, true],
    ["light", true, false],
    [null, true, true],
    [null, false, false],
  ] as const)("stored=%s, system dark=%s → dark=%s", (stored, systemDark, expected) => {
    if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
    mockSystemTheme(systemDark);

    new Function(themeInitScript)();

    expect(root.classList.contains("dark")).toBe(expected);
  });
});
