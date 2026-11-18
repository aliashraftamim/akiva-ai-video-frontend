"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { clearSession } from "@/app/admin/actions";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (pending) return;
    setPending(true);
    try {
      await api.logout();
    } catch {
      // clearSession still drops the cookie, so a failed API call cannot keep the admin signed in.
    }
    await clearSession();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={cn("flex items-center hover:text-white disabled:opacity-60", className)}
    >
      <LogOut className="size-4" aria-hidden="true" />
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
