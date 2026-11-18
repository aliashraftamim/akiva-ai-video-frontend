export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: "PENDING" | "APPROVED" | "REJECTED" | "DRAFT" | "PUBLISHED" }) {
  const styles = {
    PENDING: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300",
    APPROVED: "bg-green-100 text-green-900 dark:bg-green-400/15 dark:text-green-300",
    PUBLISHED: "bg-green-100 text-green-900 dark:bg-green-400/15 dark:text-green-300",
    REJECTED: "bg-red-100 text-red-900 dark:bg-red-400/15 dark:text-red-300",
    DRAFT: "bg-neutral-200 text-neutral-800 dark:bg-white/10 dark:text-neutral-300",
  }[status];
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
