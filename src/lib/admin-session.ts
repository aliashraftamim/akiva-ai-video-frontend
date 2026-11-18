/** Cookie set by `POST /api/auth/login` (ADR-0003). */
export const SESSION_COOKIE = "apvid_token";

/** Only paths under /admin are allowed as post-login targets. */
export function safeAdminPath(next: string | null | undefined) {
  if (!next || !next.startsWith("/admin") || next.startsWith("/admin/login")) return "/admin";
  return next;
}
