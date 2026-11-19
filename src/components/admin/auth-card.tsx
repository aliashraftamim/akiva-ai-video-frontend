import Link from "next/link";
import { Play } from "lucide-react";

/** Centered card with the logo, used by the signed-out admin pages (login, forgot/reset password). */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center bg-neutral-50 px-4 py-16 dark:bg-background">
      <div className="w-full max-w-100 rounded-2xl border bg-card p-8 shadow-sm">
        <Link href="/" className="flex items-center gap-2.5" aria-label="APVID home">
          <span className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background">
            <Play className="size-3.5 fill-current" aria-hidden="true" />
          </span>
          <span className="font-heading text-xl font-bold tracking-tight">
            APVID<span className="text-muted-foreground">.com</span>
          </span>
        </Link>
        <h1 className="mt-8 font-heading text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        {children}
      </div>
    </main>
  );
}
