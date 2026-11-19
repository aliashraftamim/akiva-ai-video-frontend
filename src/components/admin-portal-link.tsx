"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * "Admin portal" link, shown only to a signed-in admin. The session cookie is httpOnly,
 * so the browser asks the API (`GET /api/v1/auth/me`); any failure keeps the link hidden.
 */
export function AdminPortalLink({ className }: { className?: string }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .me({ signal: controller.signal })
      .then(() => setSignedIn(true))
      .catch(() => {
        // Visitors get a 401 here; nothing to show.
      });
    return () => controller.abort();
  }, []);

  if (!signedIn) return null;

  return (
    <Link
      href="/admin"
      aria-label="Admin portal"
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand",
        className,
      )}
    >
      <LayoutDashboard className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">Admin portal</span>
    </Link>
  );
}
