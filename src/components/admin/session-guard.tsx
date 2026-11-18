"use client";

import { useEffect } from "react";
import { clearSession } from "@/app/admin/actions";
import { api, isApiError } from "@/lib/api";

/**
 * `src/proxy.ts` only checks that the cookie exists. This asks the API whether the
 * session is still valid (expired token, re-seeded admin, rotated secret) and signs
 * the admin out on a 401. Other failures (API down) leave the page alone, so each
 * screen can show its own error state.
 */
export function SessionGuard() {
  useEffect(() => {
    const controller = new AbortController();
    api.me({ signal: controller.signal }).catch((error: unknown) => {
      if (controller.signal.aborted || !isApiError(error) || !error.isUnauthorized) return;
      void clearSession(window.location.pathname + window.location.search);
    });
    return () => controller.abort();
  }, []);

  return null;
}
