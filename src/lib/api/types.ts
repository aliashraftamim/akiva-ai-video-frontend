// Types for the API contract in project-docs/04-architecture/api-spec.yaml.
// Keep this file in sync with that spec: a change to one changes the other.

export type ApiErrorBody = {
  message: string;
  /** zod `flatten()` output, only on 400 responses. */
  errors?: {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  };
};

export type BoxStatus = "PENDING" | "APPROVED" | "REJECTED";

/** Preset card colours (same list as the API's BOX_ACCENT_COLORS). */
export type BoxAccent = "violet" | "blue" | "emerald" | "amber" | "rose" | "slate";

export type PublicBox = {
  id: string;
  name: string;
  slug: string;
  /** Owner-written plain text, up to 80 characters; null when not given. */
  tagline: string | null;
  /** Owner-written plain text, up to 200 characters; null when not given. */
  description: string | null;
  /** Card colour picked by the owner (see BOX_ACCENTS in box-style.ts); null = default style. */
  accentColor: BoxAccent | null;
  /** Up to 3 short selling points, plain text, up to 40 characters each. */
  highlights: string[];
  /** Button label, up to 24 characters; null = "Visit site". */
  ctaLabel: string | null;
  /** Absolute S3 URL, or a root-relative `/uploads/...` path when the API stores files on disk; pass through `assetUrl()`. */
  bannerUrl: string;
  clickCount: number;
};

export type AdminBox = PublicBox & {
  websiteUrl: string;
  status: BoxStatus;
  createdAt: string;
};

export type ArticleSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  /** ISO date-time; null means draft (admin lists only). */
  publishedAt: string | null;
};

export type Article = ArticleSummary & {
  /** Markdown. */
  content: string;
  sourceUrl: string | null;
};

export type ArticleInput = {
  title: string;
  content: string;
  excerpt?: string;
  sourceUrl?: string;
  published?: boolean;
};

export type Paged<T> = {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
};

export type PageQuery = {
  page?: number;
  /** 1–50, default 24. */
  pageSize?: number;
};

export type BoxQuery = PageQuery & { q?: string };

/** `q` matches the name or the link. */
export type AdminBoxQuery = PageQuery & { status?: BoxStatus; q?: string };

/** `counts`: boxes per status for the same search, ignoring the status filter. */
export type AdminBoxPage = Paged<AdminBox> & { counts: Record<BoxStatus, number> };

export type BoxSubmission = {
  name: string;
  websiteUrl: string;
  tagline?: string;
  description?: string;
  accentColor?: BoxAccent;
  highlights?: string[];
  ctaLabel?: string;
  banner: Blob;
  /** Honeypot: real visitors leave it empty. */
  website?: string;
};

/** `null` or "" clears tagline, description, accentColor and ctaLabel; `[]` clears highlights. */
export type AdminBoxUpdate = Partial<
  Pick<AdminBox, "status" | "name" | "websiteUrl" | "tagline" | "description" | "highlights" | "ctaLabel">
> & { accentColor?: BoxAccent | "" | null };

export type LoginInput = { email: string; password: string };

export type ForgotPasswordInput = { email: string };

/** `password`: 12+ characters, at most 72 bytes (same as ADMIN_PASSWORD). */
export type ResetPasswordInput = { token: string; password: string };

export type ChangePasswordInput = { currentPassword: string; newPassword: string };

export type MessageResponse = { message: string };

export type AdminUser = { id: string; email: string };

export type AdminStats = {
  totals: {
    boxes: number;
    approved: number;
    pending: number;
    articles: number;
    clicks: number;
  };
  topBoxes: PublicBox[];
  /** One entry per day for the last 30 days; `date` is YYYY-MM-DD. */
  clicksPerDay: { date: string; count: number }[];
};

export type Health = { status: "ok"; uptime: number };
