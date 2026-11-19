"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ExternalLink, FileText, KeyRound, LayoutDashboard, LayoutGrid, Play } from "lucide-react";
import { LogoutButton } from "@/components/admin/logout-button";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/boxes", label: "Boxes", icon: LayoutGrid },
  { href: "/admin/articles", label: "Articles", icon: FileText },
  { href: "/admin/stats", label: "Stats", icon: BarChart3 },
  { href: "/admin/account", label: "Account", icon: KeyRound },
] as const;

export function AdminNav({ pendingCount }: { pendingCount: number }) {
  return (
    <aside className="border-b bg-neutral-950 text-neutral-300 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:flex-none lg:flex-col lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 lg:px-5 lg:py-5">
        <Link href="/admin" className="flex items-center gap-2.5 text-white">
          <span className="flex size-7 items-center justify-center rounded-lg bg-white text-neutral-950">
            <Play className="size-3 fill-current" aria-hidden="true" />
          </span>
          <span className="font-heading text-lg font-bold tracking-tight">
            APVID <span className="font-medium text-neutral-400">admin</span>
          </span>
        </Link>
        <LogoutButton className="gap-1.5 text-sm lg:hidden" />
      </div>

      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0">
        {/* usePathname() must sit inside Suspense: routes with request-time params
            (e.g. /admin/articles/[id]) fail the build otherwise. */}
        <Suspense fallback={<NavLinks pathname={null} pendingCount={pendingCount} />}>
          <ActiveNavLinks pendingCount={pendingCount} />
        </Suspense>
      </nav>

      <div className="hidden flex-col gap-1 border-t border-white/10 p-3 lg:flex">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          View site
        </Link>
        <LogoutButton className="w-full gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-white/5" />
      </div>
    </aside>
  );
}

function ActiveNavLinks({ pendingCount }: { pendingCount: number }) {
  return <NavLinks pathname={usePathname()} pendingCount={pendingCount} />;
}

/** The nav links; `pathname` null (while it streams in) marks none as current. */
export function NavLinks({ pathname, pendingCount }: { pathname: string | null; pendingCount: number }) {
  const isActive = (href: string) =>
    pathname !== null && (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return items.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={cn(
        "flex flex-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-brand",
        isActive(href) && "bg-white/10 text-white",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
      {href === "/admin/boxes" && pendingCount > 0 && (
        <span className="ml-auto rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-neutral-950">
          {pendingCount}
          <span className="sr-only"> pending</span>
        </span>
      )}
    </Link>
  ));
}
