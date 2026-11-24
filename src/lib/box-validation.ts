// Client-side checks for a box's name, link, tagline and description, the same rules the API applies to a
// submission (POST /api/v1/boxes) and an admin edit (PATCH /api/v1/admin/boxes/:id), see
// backend box.dto.ts.

export const MAX_BOX_NAME_LENGTH = 80;
export const MAX_BOX_URL_LENGTH = 2048;
// zod's `z.regexes.domain`, which the API applies to the link's hostname.
const DOMAIN = /^([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

/** Error message for an invalid box name, or undefined when it is fine. */
export function boxNameError(name: string): string | undefined {
  const value = name.trim();
  if (!value) return "Enter a name.";
  if (value.length > MAX_BOX_NAME_LENGTH) return `Keep the name under ${MAX_BOX_NAME_LENGTH} characters.`;
  return undefined;
}

/** Error message for an invalid website link, or undefined when it is fine. */
export function boxUrlError(url: string): string | undefined {
  const link = url.trim();
  if (link.length > MAX_BOX_URL_LENGTH) return "The link is too long.";
  try {
    const parsed = new URL(link);
    if (["http:", "https:"].includes(parsed.protocol) && DOMAIN.test(parsed.hostname)) return undefined;
  } catch {
    // fall through
  }
  return "Enter a full link starting with https://";
}

export const MAX_BOX_TAGLINE_LENGTH = 80;
export const MAX_BOX_DESCRIPTION_LENGTH = 200;

/** The API collapses whitespace runs (including newlines) to one space and trims. */
export const normalizeBoxText = (text: string) => text.replace(/\s+/g, " ").trim();

/** Error message for an optional tagline/description over its limit, or undefined. */
export function boxTextError(text: string, max: number, label: "tagline" | "description"): string | undefined {
  return normalizeBoxText(text).length > max ? `Keep the ${label} under ${max} characters.` : undefined;
}

/** Short form of a link for lists: host and path, without the scheme or a trailing slash. */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}
