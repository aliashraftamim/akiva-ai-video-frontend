// Typed client for the Express API (contract: project-docs/04-architecture/api-spec.yaml).
// Works in Server Components and in the browser. Admin calls send the
// `apvid_token` cookie with `credentials: "include"`.

import type {
  AdminBox,
  AdminBoxPage,
  AdminBoxQuery,
  AdminBoxUpdate,
  AdminStats,
  AdminUser,
  ApiErrorBody,
  Article,
  ArticleInput,
  ArticleSummary,
  BoxQuery,
  BoxSubmission,
  ChangePasswordInput,
  ForgotPasswordInput,
  Health,
  LoginInput,
  MessageResponse,
  Paged,
  PageQuery,
  PublicBox,
  ResetPasswordInput,
} from "./types";

export const DEFAULT_API_URL = "http://localhost:5000/api/v1";

/** Base URL including the `/api/v1` prefix, without a trailing slash. */
export function apiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;
  return value.replace(/\/+$/, "");
}

/**
 * Absolute URL for a root-relative path the API serves outside `/api/v1`, such as a
 * box's `bannerUrl` (`/uploads/...`). Absolute URLs pass through unchanged.
 */
export function assetUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const origin = new URL(apiBaseUrl()).origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

type QueryValue = string | number | boolean | undefined | null;

export function apiUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${apiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

export class ApiError extends Error {
  /** HTTP status, or 0 when the request never got a response. */
  readonly status: number;
  readonly fieldErrors: Record<string, string[] | undefined>;

  constructor(status: number, message: string, errors?: ApiErrorBody["errors"]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = errors?.fieldErrors ?? {};
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isRateLimited() {
    return this.status === 429;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

type RequestOptions = Omit<RequestInit, "body"> & {
  query?: Record<string, QueryValue>;
  /** Plain objects are sent as JSON; FormData is sent as multipart. */
  body?: unknown;
  /**
   * In the browser, call the API through the frontend host (`/api/v1/...`, rewritten to the
   * backend by next.config.ts) instead of NEXT_PUBLIC_API_URL. Credentialed calls always do.
   */
  sameOrigin?: boolean;
};

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  if (!response.headers.get("content-type")?.includes("application/json")) return undefined;
  const text = await response.text();
  return text ? JSON.parse(text) : undefined;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { query, body, headers, sameOrigin, ...init } = options;
  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    // Let fetch set the multipart boundary.
    payload = body;
  } else if (body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    const directUrl = apiUrl(path, query);
    // Keep browser sessions (and uploads) on the frontend host, including when opened by LAN
    // IP, where NEXT_PUBLIC_API_URL (localhost) is unreachable or not an allowed CORS origin.
    // Server Components still call Express directly with their forwarded cookie.
    const url = typeof window !== "undefined" && (sameOrigin || init.credentials === "include")
      ? `/api/v1${directUrl.slice(apiBaseUrl().length)}`
      : directUrl;
    response = await fetch(url, { ...init, headers: finalHeaders, body: payload });
  } catch {
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }

  let data: unknown;
  try {
    data = await readJson(response);
  } catch {
    data = undefined;
    if (response.ok) throw new ApiError(response.status, "The server sent an invalid response.");
  }

  if (!response.ok) {
    const errorBody = (data ?? {}) as Partial<ApiErrorBody>;
    throw new ApiError(
      response.status,
      typeof errorBody.message === "string"
        ? errorBody.message
        : `Request failed with status ${response.status}`,
      errorBody.errors,
    );
  }

  return data as T;
}

const admin = { credentials: "include" } as const satisfies RequestInit;

/** Fetch options callers may pass through, e.g. `{ next: { revalidate: 60 } }`. */
type FetchOptions = Omit<RequestInit, "body" | "method">;

export const api = {
  health: (init?: FetchOptions) => request<Health>("/health", init),

  // Public
  listBoxes: (query: BoxQuery = {}, init?: FetchOptions) =>
    request<Paged<PublicBox>>("/boxes", { ...init, query }),

  submitBox: (input: BoxSubmission) => {
    const form = new FormData();
    form.set("name", input.name);
    form.set("websiteUrl", input.websiteUrl);
    if (input.tagline) form.set("tagline", input.tagline);
    if (input.description) form.set("description", input.description);
    if (input.accentColor) form.set("accentColor", input.accentColor);
    // Repeated field: the API reads one value as a string and several as an array.
    for (const highlight of input.highlights ?? []) if (highlight) form.append("highlights", highlight);
    if (input.ctaLabel) form.set("ctaLabel", input.ctaLabel);
    form.set("banner", input.banner);
    form.set("website", input.website ?? "");
    return request<void>("/boxes", { method: "POST", body: form, sameOrigin: true });
  },

  /** Href for a box: the API counts the click, then redirects to its site. */
  boxHref: (id: string) => apiUrl(`/go/${encodeURIComponent(id)}`),

  listArticles: (query: PageQuery = {}, init?: FetchOptions) =>
    request<Paged<ArticleSummary>>("/articles", { ...init, query }),

  getArticle: (slug: string, init?: FetchOptions) =>
    request<Article>(`/articles/${encodeURIComponent(slug)}`, init),

  // Auth
  login: (input: LoginInput) =>
    request<AdminUser>("/auth/login", { ...admin, method: "POST", body: input }),

  logout: () => request<void>("/auth/logout", { ...admin, method: "POST" }),

  me: (init?: FetchOptions) => request<AdminUser>("/auth/me", { ...init, ...admin }),

  /** Emails a reset link when the address is the admin's; the answer is the same either way. */
  forgotPassword: (input: ForgotPasswordInput) =>
    request<MessageResponse>("/auth/forgot-password", { ...admin, method: "POST", body: input }),

  /** Sets a new password from an emailed link; the API also clears the session cookie. */
  resetPassword: (input: ResetPasswordInput) =>
    request<void>("/auth/reset-password", { ...admin, method: "POST", body: input }),

  /** Changes the signed-in admin's password; the API signs out every session and clears the cookie. */
  changePassword: (input: ChangePasswordInput) =>
    request<void>("/auth/change-password", { ...admin, method: "POST", body: input }),

  // Admin
  admin: {
    listBoxes: (query: AdminBoxQuery = {}, init?: FetchOptions) =>
      request<AdminBoxPage>("/admin/boxes", { ...init, ...admin, query }),

    updateBox: (id: string, update: AdminBoxUpdate) =>
      request<AdminBox>(`/admin/boxes/${encodeURIComponent(id)}`, {
        ...admin,
        method: "PATCH",
        body: update,
      }),

    deleteBox: (id: string) =>
      request<void>(`/admin/boxes/${encodeURIComponent(id)}`, { ...admin, method: "DELETE" }),

    listArticles: (init?: FetchOptions) =>
      request<{ items: Article[] }>("/admin/articles", { ...init, ...admin }),

    createArticle: (input: ArticleInput) =>
      request<Article>("/admin/articles", { ...admin, method: "POST", body: input }),

    updateArticle: (id: string, input: Partial<ArticleInput>) =>
      request<Article>(`/admin/articles/${encodeURIComponent(id)}`, {
        ...admin,
        method: "PATCH",
        body: input,
      }),

    deleteArticle: (id: string) =>
      request<void>(`/admin/articles/${encodeURIComponent(id)}`, { ...admin, method: "DELETE" }),

    stats: (init?: FetchOptions) => request<AdminStats>("/admin/stats", { ...init, ...admin }),
  },
};
