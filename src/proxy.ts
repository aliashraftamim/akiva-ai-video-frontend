import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/admin-session";

/** Admin pages that work without a session (ADR-0010 adds the password reset pages). */
const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/admin/forgot-password", "/admin/reset-password"]);

// Optimistic check only: the API verifies the JWT on every /api/v1/admin call (ADR-0003).
export function proxy(request: NextRequest) {
  // Server action POSTs are not page loads. Redirecting one breaks the action: logout clears
  // the cookie through the API first, so its `clearSession` call would never run.
  if (request.headers.has("next-action")) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  // A deleted cookie can arrive as `apvid_token=` (a server action's redirect forwards it
  // that way), which is no session.
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSession && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  // Only login bounces a signed-in admin; a reset link must still open (the cookie may be stale).
  if (hasSession && pathname === "/admin/login") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
