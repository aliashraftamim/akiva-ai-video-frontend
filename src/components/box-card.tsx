import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCount, type Box } from "@/lib/mock-data";

type BoxBannerProps = {
  name: string;
  banner?: Box["banner"];
  className?: string;
  /** Thumbnail size for admin lists: shows the initial instead of the full name. */
  compact?: boolean;
  children?: React.ReactNode;
};

/** Placeholder banner until uploaded images are served by the API. */
export function BoxBanner({ name, banner, className, compact, children }: BoxBannerProps) {
  return (
    <div
      className={cn("relative aspect-video overflow-hidden bg-muted", className)}
      style={banner ? { backgroundColor: banner.bg } : undefined}
    >
      {banner && (
        <>
          <div
            aria-hidden="true"
            className={cn(
              "absolute rounded-full",
              compact
                ? "-right-2 -bottom-3 size-10 border-[6px]"
                : "-right-7 -bottom-10 size-40 border-[22px]",
            )}
            style={{ borderColor: banner.accent }}
          />
          <div
            aria-hidden={compact || undefined}
            className={cn(
              "absolute font-heading font-bold tracking-tight",
              compact ? "bottom-1 left-2 text-sm" : "bottom-4 left-5 text-2xl",
            )}
            style={{ color: banner.fg }}
          >
            {compact ? name.charAt(0) : name}
          </div>
        </>
      )}
      {children}
    </div>
  );
}

export function BoxCard({ box, rank }: { box: Box; rank: number }) {
  const isTop = rank <= 3;

  return (
    <a
      href={box.url}
      target="_blank"
      rel="noopener"
      aria-label={`${box.name}, ${formatCount(box.clickCount)} clicks, opens ${box.domain} in a new tab`}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(10,10,10,0.08)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand"
    >
      <BoxBanner name={box.name} banner={box.banner}>
        <span
          className={cn(
            "absolute top-3 left-3 flex h-6.5 min-w-8 items-center justify-center rounded-full px-2 text-[13px] font-semibold",
            isTop ? "bg-white text-neutral-950" : "bg-neutral-950/70 text-white",
          )}
        >
          #{rank}
        </span>
      </BoxBanner>
      <div className="flex items-center gap-3 px-4 pt-3.5 pb-4">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{box.name}</div>
          <div className="mt-0.5 truncate text-sm text-muted-foreground">{box.domain}</div>
        </div>
        <div className="text-right">
          <div className="text-[15px] font-semibold tabular-nums">{formatCount(box.clickCount)}</div>
          <div className="text-xs text-muted-foreground">clicks</div>
        </div>
        <ArrowUpRight
          className="size-4.5 text-muted-foreground transition-colors group-hover:text-foreground"
          aria-hidden="true"
        />
      </div>
    </a>
  );
}
