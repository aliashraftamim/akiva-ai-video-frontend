import { isApiError } from "@/lib/api";

/** Cookie set by `POST /api/v1/auth/login` (ADR-0003). */
export const SESSION_COOKIE = "apvid_token";

/** Only paths under /admin are allowed as post-login targets. */
export function safeAdminPath(next: string | null | undefined) {
  if (!next || !next.startsWith("/admin") || next.startsWith("/admin/login")) return "/admin";
  return next;
}

/** Login URL that returns to `next` afterwards (when it is a safe admin path). */
export function loginPath(next?: string | null) {
  const target = safeAdminPath(next);
  return target === "/admin" ? "/admin/login" : `/admin/login?next=${encodeURIComponent(target)}`;
}

/** Message shown on the login form for a failed `POST /api/v1/auth/login`. */
export function loginErrorMessage(error: unknown) {
  if (!isApiError(error)) return "Something went wrong. Try again.";
  if (error.status === 400 || error.isUnauthorized) return "Wrong email or password.";
  if (error.isRateLimited) return "Too many failed attempts. Wait 15 minutes and try again.";
  if (error.status === 0) return error.message;
  return "The server could not sign you in. Try again in a moment.";
}
