import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/admin-session";

/**
 * Fetch options for an admin API call made from a Server Component. The browser sends
 * `apvid_token` to the API by itself; a server-side fetch does not, so this forwards it.
 * Calls `cookies()`, so render the caller inside `<Suspense>` (cacheComponents).
 */
export async function adminFetchInit(): Promise<{ headers: Record<string, string> }> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return { headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : {} };
}
