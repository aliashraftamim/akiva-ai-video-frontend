// Card style an owner can pick when submitting a box: a preset colour, up to 3 highlights
// and the button text. Limits match the API (backend box.dto.ts).
import type { BoxAccent } from "@/lib/api";

export const MAX_BOX_HIGHLIGHTS = 3;
export const MAX_BOX_HIGHLIGHT_LENGTH = 40;
export const MAX_BOX_CTA_LENGTH = 24;
export const DEFAULT_BOX_CTA = "Visit site";

/**
 * Preset colours. Plain hex values (not Tailwind classes) so they apply through inline
 * styles; each `accent` is dark enough for white button text (WCAG AA).
 */
export const BOX_ACCENTS: Record<BoxAccent, { label: string; accent: string; soft: string }> = {
  violet: {
    label: "Violet",
    accent: "#6d28d9",
    soft: "rgba(109, 40, 217, 0.12)",
  },
  blue: { label: "Blue", accent: "#1d4ed8", soft: "rgba(29, 78, 216, 0.12)" },
  emerald: {
    label: "Green",
    accent: "#047857",
    soft: "rgba(4, 120, 87, 0.12)",
  },
  amber: { label: "Orange", accent: "#b45309", soft: "rgba(180, 83, 9, 0.12)" },
  rose: { label: "Red", accent: "#be123c", soft: "rgba(190, 18, 60, 0.12)" },
  slate: {
    label: "Graphite",
    accent: "#334155",
    soft: "rgba(51, 65, 85, 0.12)",
  },
};

export const BOX_ACCENT_NAMES = Object.keys(BOX_ACCENTS) as BoxAccent[];

/** Colours for a box, or null for the default style (also for a name this build does not know). */
export const boxAccent = (name: string | null | undefined) =>
  name && name in BOX_ACCENTS ? BOX_ACCENTS[name as BoxAccent] : null;
