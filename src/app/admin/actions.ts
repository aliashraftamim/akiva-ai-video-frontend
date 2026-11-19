"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, loginPath } from "@/lib/admin-session";

/**
 * Drops the session cookie and sends the admin to the login page.
 *
 * The API sets `apvid_token` as a host-only cookie. Cookies ignore the port, and in
 * production the API is served from the frontend host (ADR-0003), so this deletes the
 * same cookie. It is the fallback when `POST /api/v1/auth/logout` fails, and the way out
 * of a stale cookie: without it, `src/proxy.ts` would bounce between /admin/login and
 * /admin forever.
 */
export async function clearSession(next?: string) {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect(loginPath(next));
}
