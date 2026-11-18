"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { AdminPortalLink } from "@/components/admin-portal-link";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/articles", label: "Articles" },
] as const;

/** Nav links; `pathname` is unknown (no active link) in the prerendered fallback. */
function NavLinks({ pathname }: { pathname?: string }) {
  const isActive = (href: string) =>
    pathname !== undefined && (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return navItems.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={isActive(item.href) ? "page" : undefined}
      className={cn(
        "rounded-lg px-3 py-2 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand",
        isActive(item.href) && "bg-muted text-foreground",
      )}
    >
      {item.label}
    </Link>
  ));
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:gap-8 sm:px-6">
        <Link
          href="/"
          aria-label="APVID home"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background">
            <Play className="size-3.5 fill-current" aria-hidden="true" />
          </span>
          <span className="font-heading text-xl font-bold tracking-tight">
            APVID<span className="text-muted-foreground">.com</span>
          </span>
        </Link>

        <nav aria-label="Main" className="flex flex-1 gap-1">
          {/* The pathname of a page with an unknown dynamic param (e.g. /articles/[slug])
              only exists at request time, so the active state streams in. */}
          <Suspense fallback={<NavLinks />}>
            <ActiveNavLinks />
          </Suspense>
        </nav>

        <AdminPortalLink />

        <ThemeToggle className="-mr-2 sm:mr-0" />

        <Link
          href="/submit"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-4 text-[15px] font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Add Your Box</span>
          <span className="sm:hidden">Add box</span>
        </Link>
      </div>
    </header>
  );
}
