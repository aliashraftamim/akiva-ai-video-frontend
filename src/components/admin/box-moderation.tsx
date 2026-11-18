"use client";

import { useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ExternalLink, Pencil, Search, Trash2, X } from "lucide-react";
import { BoxBanner } from "@/components/box-card";
import { StatusBadge } from "@/components/admin/page-header";
import { adminInputClass, primaryButtonClass, secondaryButtonClass } from "@/components/admin/styles";
import type { AdminBox, BoxStatus } from "@/lib/mock-admin";
import { formatCount, formatDate } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

type Filter = BoxStatus | "ALL";

const filters: { value: Filter; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

function parseFilter(value: string | null): Filter {
  return filters.some((filter) => filter.value === value) ? (value as Filter) : "PENDING";
}

export function BoxModeration({ initialBoxes }: { initialBoxes: AdminBox[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const filter = parseFilter(useSearchParams().get("status"));
  const [boxes, setBoxes] = useState(initialBoxes);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const counts = Object.fromEntries(
    filters.map(({ value }) => [
      value,
      value === "ALL" ? boxes.length : boxes.filter((box) => box.status === value).length,
    ]),
  ) as Record<Filter, number>;

  const needle = query.trim().toLowerCase();
  const visible = boxes.filter(
    (box) =>
      (filter === "ALL" || box.status === filter) &&
      (!needle || box.name.toLowerCase().includes(needle) || box.domain.toLowerCase().includes(needle)),
  );

  function selectFilter(next: Filter) {
    router.replace(`${pathname}?status=${next}`, { scroll: false });
  }

  // TODO(T16): replace the local updates below with PATCH/DELETE /api/admin/boxes/:id (T8).
  function setStatus(box: AdminBox, status: BoxStatus) {
    setBoxes((current) => current.map((item) => (item.id === box.id ? { ...item, status } : item)));
    setAnnouncement(`${box.name} ${status === "APPROVED" ? "approved" : "rejected"}.`);
  }

  function saveEdit(id: string, name: string, url: string) {
    const domain = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    setBoxes((current) => current.map((item) => (item.id === id ? { ...item, name, url, domain } : item)));
    setEditingId(null);
    setAnnouncement(`${name} saved.`);
  }

  function remove(box: AdminBox) {
    setBoxes((current) => current.filter((item) => item.id !== box.id));
    setConfirmDeleteId(null);
    setAnnouncement(`${box.name} deleted.`);
  }

  return (
    <div className="mt-8">
      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">
          {filters.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => selectFilter(value)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand",
                filter === value && "bg-foreground text-background hover:text-background",
              )}
            >
              {label}
              <span className="tabular-nums opacity-70">{counts[value]}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Search boxes</span>
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or domain"
            className={cn(adminInputClass, "pl-10")}
          />
        </label>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border bg-card">
        {visible.length === 0 ? (
          <p className="px-6 py-16 text-center text-muted-foreground">
            {filter === "PENDING" && !needle
              ? "The queue is empty. New submissions appear here."
              : "No boxes match this filter."}
          </p>
        ) : (
          <ul className="divide-y">
            {visible.map((box) => (
              <li key={box.id} className="px-4 py-4 sm:px-5">
                {editingId === box.id ? (
                  <EditRow box={box} onCancel={() => setEditingId(null)} onSave={saveEdit} />
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <BoxBanner name={box.name} banner={box.banner} compact className="w-28 flex-none rounded-lg" />
                    <div className="min-w-0 flex-[1_1_200px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{box.name}</p>
                        <StatusBadge status={box.status} />
                      </div>
                      <a
                        href={box.url}
                        target="_blank"
                        rel="noopener"
                        className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm text-muted-foreground hover:text-foreground"
                      >
                        {box.domain}
                        <ExternalLink className="size-3.5 flex-none" aria-hidden="true" />
                      </a>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Submitted {formatDate(box.createdAt)}
                        {box.status === "APPROVED" && ` · ${formatCount(box.clickCount)} clicks`}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {confirmDeleteId === box.id ? (
                        <>
                          <span className="self-center text-sm">Delete {box.name}?</span>
                          <button
                            type="button"
                            onClick={() => remove(box)}
                            className="inline-flex h-10 items-center rounded-xl bg-destructive px-4 text-sm font-semibold text-white hover:opacity-90"
                          >
                            Delete
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className={secondaryButtonClass}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          {box.status !== "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => setStatus(box, "APPROVED")}
                              aria-label={`Approve ${box.name}`}
                              className={primaryButtonClass}
                            >
                              <Check className="size-4" aria-hidden="true" />
                              Approve
                            </button>
                          )}
                          {box.status !== "REJECTED" && (
                            <button
                              type="button"
                              onClick={() => setStatus(box, "REJECTED")}
                              aria-label={`Reject ${box.name}`}
                              className={secondaryButtonClass}
                            >
                              <X className="size-4" aria-hidden="true" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingId(box.id)}
                            aria-label={`Edit ${box.name}`}
                            className={cn(secondaryButtonClass, "w-10 px-0")}
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(box.id)}
                            aria-label={`Delete ${box.name}`}
                            className={cn(secondaryButtonClass, "w-10 px-0 text-destructive")}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function EditRow({
  box,
  onCancel,
  onSave,
}: {
  box: AdminBox;
  onCancel: () => void;
  onSave: (id: string, name: string, url: string) => void;
}) {
  const ids = useId();
  const [name, setName] = useState(box.name);
  const [url, setUrl] = useState(box.url);
  const [error, setError] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || name.trim().length > 80) return setError("Name must be 1–80 characters.");
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    } catch {
      return setError("Enter a full link starting with https://");
    }
    onSave(box.id, name.trim(), url.trim());
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-wrap items-end gap-3">
      <div className="flex-[1_1_200px]">
        <label htmlFor={`${ids}-name`} className="mb-1.5 block text-sm font-semibold">
          Name
        </label>
        <input id={`${ids}-name`} value={name} onChange={(event) => setName(event.target.value)} className={adminInputClass} />
      </div>
      <div className="flex-[2_1_260px]">
        <label htmlFor={`${ids}-url`} className="mb-1.5 block text-sm font-semibold">
          Website URL
        </label>
        <input id={`${ids}-url`} type="url" value={url} onChange={(event) => setUrl(event.target.value)} className={adminInputClass} />
      </div>
      <div className="flex gap-2">
        <button type="submit" className={cn(primaryButtonClass, "h-11")}>
          Save
        </button>
        <button type="button" onClick={onCancel} className={cn(secondaryButtonClass, "h-11")}>
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
