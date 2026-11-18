"use client";

import { useLayoutEffect } from "react";
import { applyTheme, darkQuery, readStoredTheme, resolveTheme } from "@/lib/theme";

/**
 * Keeps the `.dark` class on <html> correct after hydration. In development,
 * Strict Mode's remount resets <html> attributes and drops the class the inline
 * script set, so it is re-applied here. It also follows OS theme changes while
 * the visitor has not picked a theme.
 */
export function ThemeKeeper() {
  useLayoutEffect(() => {
    applyTheme(resolveTheme());

    const media = window.matchMedia(darkQuery);
    const onChange = () => {
      if (readStoredTheme() === null) applyTheme(media.matches ? "dark" : "light");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return null;
}
