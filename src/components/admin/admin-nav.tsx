"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ExternalLink, FileText, LayoutDashboard, LayoutGrid, LogOut, Play } from "lucide-react";
import { logout } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/boxes", label: "Boxes", icon: LayoutGrid },
  { href: "/admin/articles", label: "Articles", icon: FileText },
  { href: "/admin/stats", label: "Stats", icon: BarChart3 },
] as const;

export function AdminNav({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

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
        <form action={logout} className="lg:hidden">
          <button type="submit" className="flex items-center gap-1.5 text-sm hover:text-white">
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </form>
      </div>

      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0">
        {items.map(({ href, label, icon: Icon }) => (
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
        ))}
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
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        </form>
      </div>
    </aside>
  );
}
