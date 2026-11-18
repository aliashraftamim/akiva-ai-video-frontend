import { isApiError } from "@/lib/api";

/** Visitor-facing reason a server-side load failed (shown under a `LoadError` title). */
export function loadErrorMessage(error: unknown): string {
  return isApiError(error) && error.isRateLimited
    ? "Too many requests right now. Wait a moment and try again."
    : "Something went wrong on our side. Please try again.";
}

/**
 * Same for admin screens. A 401 means the session ended; `SessionGuard` signs the admin
 * out at the same time, so the message only has to explain the redirect.
 */
export function adminLoadErrorMessage(error: unknown): string {
  if (isApiError(error) && error.isUnauthorized) return "Your session has ended. Sign in again to continue.";
  return loadErrorMessage(error);
}
