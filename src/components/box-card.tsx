import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { api, assetUrl, type PublicBox } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { boxAccent, DEFAULT_BOX_CTA } from "@/lib/box-style";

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

/** Thin bar in the owner's colour across the top of a card; nothing for the default style. */
export function BoxAccentBar({ accentColor }: { accentColor?: string | null }) {
  const colors = boxAccent(accentColor);
  if (!colors) return null;
  return <div aria-hidden="true" className="h-1.5" style={{ backgroundColor: colors.accent }} />;
}

/** The owner's highlights as small chips (plain text). The dot takes the card colour. */
export function BoxHighlights({
  highlights,
  accentColor,
  className,
}: {
  highlights?: string[];
  accentColor?: string | null;
  className?: string;
}) {
  const items = (highlights ?? []).filter(Boolean);
  if (items.length === 0) return null;
  const colors = boxAccent(accentColor);
  return (
    <ul className={cn("mt-2.5 flex flex-wrap gap-1.5", className)}>
      {items.map((item, index) => (
        <li
          key={`${index}-${item}`}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
        >
          <span
            aria-hidden="true"
            className="size-1.5 flex-none rounded-full bg-foreground/50"
            style={colors ? { backgroundColor: colors.accent } : undefined}
          />
          <span className="truncate">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Button-styled label at the bottom of a card, shown once the owner picked a colour or wrote
 * a label. A span, not a button: the whole card is already the link.
 */
export function BoxCta({ ctaLabel, accentColor }: { ctaLabel?: string | null; accentColor?: string | null }) {
  const colors = boxAccent(accentColor);
  if (!ctaLabel && !colors) return null;
  return (
    <span
      className={cn(
        "mt-3.5 inline-flex h-9 max-w-full items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold",
        colors ? "text-white" : "bg-foreground text-background",
      )}
      style={colors ? { backgroundColor: colors.accent } : undefined}
    >
      <span className="truncate">{ctaLabel || DEFAULT_BOX_CTA}</span>
      <ArrowUpRight className="size-4 flex-none" aria-hidden="true" />
    </span>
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
      <BoxAccentBar accentColor={box.accentColor} />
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
        <BoxHighlights highlights={box.highlights} accentColor={box.accentColor} />
        <BoxCta ctaLabel={box.ctaLabel} accentColor={box.accentColor} />
      </div>
    </a>
  );
}
