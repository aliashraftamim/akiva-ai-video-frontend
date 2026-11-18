import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-4 py-7 text-sm text-muted-foreground sm:px-6">
        <p>© 2026 APVID.COM — the central repository for AI video.</p>
        <nav aria-label="Footer" className="flex gap-5">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <Link href="/articles" className="hover:text-foreground">
            Articles
          </Link>
          <Link href="/submit" className="hover:text-foreground">
            Add Your Box
          </Link>
        </nav>
      </div>
    </footer>
  );
}
