import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { api, assetUrl, type PublicBox } from "@/lib/api";
import { formatCount } from "@/lib/format";

type BoxBannerProps = {
  name: string;
  /** Uploaded banner image (absolute URL). Takes precedence over `banner`. */
  src?: string;
  /** Colour placeholder for mock data in admin screens that are not wired to the API yet. */
  banner?: { bg: string; fg: string; accent: string };
  className?: string;
  /** Thumbnail size for admin lists: shows the initial instead of the full name. */
  compact?: boolean;
  children?: React.ReactNode;
};

export function BoxBanner({ name, src, banner, className, compact, children }: BoxBannerProps) {
  return (
    <div
      className={cn("relative aspect-video overflow-hidden bg-muted", className)}
      style={!src && banner ? { backgroundColor: banner.bg } : undefined}
    >
      {src ? (
        // Banners are already resized and compressed by the API (sharp), and the API host
        // is configured at deploy time, so next/image optimization adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        banner && (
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
        )
      )}
      {children}
    </div>
  );
}

/**
 * The owner's optional tagline and description (plain text, rendered as text so no markup
 * runs). Clamped so one long pitch does not stretch its row of the grid.
 */
export function BoxText({
  tagline,
  description,
  className,
}: {
  tagline?: string | null;
  description?: string | null;
  className?: string;
}) {
  if (!tagline && !description) return null;
  return (
    <div className={cn("mt-2 space-y-1 text-sm", className)}>
      {tagline && <p className="line-clamp-2 font-medium">{tagline}</p>}
      {description && <p className="line-clamp-3 leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}

/** `rank` is omitted while searching, where the position is not the overall rank. */
export function BoxCard({ box, rank }: { box: PublicBox; rank?: number }) {
  const isTop = rank !== undefined && rank <= 3;

  return (
    <a
      href={api.boxHref(box.id)}
      target="_blank"
      rel="noopener"
      aria-label={`${rank ? `#${rank} ` : ""}${box.name}, ${formatCount(box.clickCount)} clicks, opens its site in a new tab`}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(10,10,10,0.08)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand"
    >
      <BoxBanner name={box.name} src={assetUrl(box.bannerUrl)}>
        {rank !== undefined && (
          <span
            className={cn(
              "absolute top-3 left-3 flex h-6.5 min-w-8 items-center justify-center rounded-full px-2 text-[13px] font-semibold",
              isTop ? "bg-white text-neutral-950" : "bg-neutral-950/70 text-white",
            )}
          >
            #{rank}
          </span>
        )}
      </BoxBanner>
      <div className="px-4 pt-3.5 pb-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 truncate font-semibold">{box.name}</div>
          <div className="text-right">
            <div className="text-[15px] font-semibold tabular-nums">{formatCount(box.clickCount)}</div>
            <div className="text-xs text-muted-foreground">clicks</div>
          </div>
          <ArrowUpRight
            className="size-4.5 text-muted-foreground transition-colors group-hover:text-foreground"
            aria-hidden="true"
          />
        </div>
        <BoxText tagline={box.tagline} description={box.description} />
      </div>
    </a>
  );
}
