"use client";

import { useEffect, useId, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ExternalLink, LoaderCircle, Pencil, Search, Trash2, X } from "lucide-react";
import { clearSession } from "@/app/admin/actions";
import {
  moderationHref,
  STATUS_FILTERS,
  type ModerationParams,
  type StatusFilter,
} from "@/components/admin/box-moderation-params";
import { StatusBadge } from "@/components/admin/page-header";
import { adminInputClass, primaryButtonClass, secondaryButtonClass } from "@/components/admin/styles";
import { BoxBanner, BoxHighlights, BoxText } from "@/components/box-card";
import { MAX_QUERY_LENGTH } from "@/components/box-directory";
import { SEARCH_DEBOUNCE_MS } from "@/components/box-search";
import { api, assetUrl, isApiError, type AdminBox, type AdminBoxPage, type BoxStatus } from "@/lib/api";
import {
  boxNameError,
  boxTextError,
  boxUrlError,
  displayUrl,
  MAX_BOX_DESCRIPTION_LENGTH,
  MAX_BOX_NAME_LENGTH,
  MAX_BOX_TAGLINE_LENGTH,
  normalizeBoxText,
} from "@/lib/box-validation";
import { formatCount, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type EditField = "name" | "url" | "tagline" | "description";
type EditErrors = Partial<Record<EditField | "form", string>>;
type EditValues = { name: string; websiteUrl: string; tagline: string; description: string };

const hasFieldError = (errors: EditErrors) =>
  !!(errors.name || errors.url || errors.tagline || errors.description);

/** Message for a failed admin action; field errors only come from an edit. */
function describeFailure(error: unknown, box: AdminBox): EditErrors {
  if (!isApiError(error)) return { form: "Something went wrong. Try again." };
  if (error.status === 0) return { form: error.message };
  if (error.isNotFound) return { form: `${box.name} no longer exists. The list has been refreshed.` };
  if (error.isRateLimited) return { form: "Too many requests right now. Wait a moment and try again." };
  if (error.status === 400) {
    const { name, websiteUrl, tagline, description } = error.fieldErrors;
    const fields: EditErrors = {
      name: name?.[0],
      url: websiteUrl?.[0],
      tagline: tagline?.[0],
      description: description?.[0],
    };
    if (hasFieldError(fields)) return fields;
    return { form: "The change was not accepted. Check the fields and try again." };
  }
  return { form: "The server could not save the change. Try again in a moment." };
}

export function BoxModeration({ result, params }: { result: AdminBoxPage; params: ModerationParams }) {
  const router = useRouter();
  const pathname = usePathname();
  const [refreshing, startRefresh] = useTransition();

  // Local copy so an action shows at once; a new result from the server replaces it.
  const [boxes, setBoxes] = useState(result.items);
  const [shownResult, setShownResult] = useState(result);
  if (result !== shownResult) {
    setShownResult(result);
    setBoxes(result.items);
  }

  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState("");

  const counts: Record<StatusFilter, number> = {
    ...result.counts,
    ALL: result.counts.PENDING + result.counts.APPROVED + result.counts.REJECTED,
  };
  const { status: filter, q } = params;
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  function navigate(next: Partial<ModerationParams>) {
    router.replace(moderationHref({ ...params, page: 1, ...next }), { scroll: false });
  }

  /** Runs one API action; returns the failure (if any) so an edit can show field errors. */
  async function run(box: AdminBox, action: () => Promise<void>): Promise<EditErrors | null> {
    setBusyId(box.id);
    setError("");
    try {
      await action();
      // Counts, other pages and the nav badge come from the server.
      startRefresh(() => router.refresh());
      return null;
    } catch (failure) {
      if (isApiError(failure) && failure.isUnauthorized) {
        await clearSession(pathname + window.location.search);
        return null;
      }
      const errors = describeFailure(failure, box);
      if (errors.form) setError(errors.form);
      if (isApiError(failure) && failure.isNotFound) startRefresh(() => router.refresh());
      return errors;
    } finally {
      setBusyId(null);
    }
  }

  function replaceBox(updated: AdminBox) {
    setBoxes((current) =>
      // A box that leaves the current tab drops out of the list.
      filter !== "ALL" && updated.status !== filter
        ? current.filter((item) => item.id !== updated.id)
        : current.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  function setStatus(box: AdminBox, status: BoxStatus) {
    return run(box, async () => {
      replaceBox(await api.admin.updateBox(box.id, { status }));
      setAnnouncement(`${box.name} ${status === "APPROVED" ? "approved" : "rejected"}.`);
    });
  }

  function saveEdit(box: AdminBox, values: EditValues) {
    return run(box, async () => {
      // "" clears the tagline/description.
      replaceBox(await api.admin.updateBox(box.id, values));
      setEditingId(null);
      setAnnouncement(`${values.name} saved.`);
    });
  }

  function remove(box: AdminBox) {
    return run(box, async () => {
      await api.admin.deleteBox(box.id);
      setBoxes((current) => current.filter((item) => item.id !== box.id));
      setConfirmDeleteId(null);
      setAnnouncement(`${box.name} deleted.`);
    });
  }

  let emptyMessage: React.ReactNode = null;
  if (result.total === 0) {
    emptyMessage = q
      ? `No boxes match “${q}”.`
      : filter === "PENDING"
        ? "The queue is empty. New submissions appear here."
        : "No boxes with this status.";
  } else if (boxes.length === 0) {
    emptyMessage =
      result.items.length === 0 ? (
        <>
          This page is empty.{" "}
          <Link href={moderationHref({ ...params, page: 1 })} className="font-semibold underline">
            Go to the first page
          </Link>
        </>
      ) : (
        "Every box on this page has been handled."
      );
  }

  return (
    <div className="mt-8">
      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">
          {STATUS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => navigate({ status: value })}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand",
                filter === value && "bg-foreground text-background hover:text-background",
              )}
            >
              {label}
              <span className="tabular-nums opacity-70">{formatCount(counts[value])}</span>
            </button>
          ))}
        </div>
        <ModerationSearch status={filter} q={q} pending={refreshing} />
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="mt-5 overflow-hidden rounded-2xl border bg-card">
        {emptyMessage ? (
          <p className="px-6 py-16 text-center text-muted-foreground">{emptyMessage}</p>
        ) : (
          <ul className="divide-y">
            {boxes.map((box) => {
              const busy = busyId === box.id;
              return (
                <li key={box.id} className="px-4 py-4 sm:px-5" aria-busy={busy || undefined}>
                  {editingId === box.id ? (
                    <EditRow
                      box={box}
                      busy={busy}
                      onCancel={() => setEditingId(null)}
                      onSave={(values) => saveEdit(box, values)}
                    />
                  ) : (
                    <div className="flex flex-wrap items-center gap-4">
                      <BoxBanner name={box.name} src={assetUrl(box.bannerUrl)} compact className="w-28 flex-none rounded-lg" />
                      <div className="min-w-0 flex-[1_1_200px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">{box.name}</p>
                          <StatusBadge status={box.status} />
                        </div>
                        <a
                          href={box.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex max-w-full items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                        >
                          <span className="truncate">{displayUrl(box.websiteUrl)}</span>
                          <ExternalLink className="size-3.5 flex-none" aria-hidden="true" />
                        </a>
                        <BoxText tagline={box.tagline} description={box.description} className="mt-1" />
                        <BoxHighlights highlights={box.highlights} accentColor={box.accentColor} className="mt-1.5" />
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Submitted {formatDate(box.createdAt)}
                          {box.status === "APPROVED" && ` · ${formatCount(box.clickCount)} clicks`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {busy && <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
                        {confirmDeleteId === box.id ? (
                          <>
                            <span className="text-sm">Delete {box.name}?</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => remove(box)}
                              className="inline-flex h-10 items-center rounded-xl bg-destructive px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteId(null)}
                              className={secondaryButtonClass}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {box.status !== "APPROVED" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setStatus(box, "APPROVED")}
                                aria-label={`Approve ${box.name}`}
                                className={cn(primaryButtonClass, "disabled:opacity-60")}
                              >
                                <Check className="size-4" aria-hidden="true" />
                                Approve
                              </button>
                            )}
                            {box.status !== "REJECTED" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setStatus(box, "REJECTED")}
                                aria-label={`Reject ${box.name}`}
                                className={cn(secondaryButtonClass, "disabled:opacity-60")}
                              >
                                <X className="size-4" aria-hidden="true" />
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setEditingId(box.id)}
                              aria-label={`Edit ${box.name}`}
                              className={cn(secondaryButtonClass, "w-10 px-0 disabled:opacity-60")}
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteId(box.id)}
                              aria-label={`Delete ${box.name}`}
                              className={cn(secondaryButtonClass, "w-10 px-0 text-destructive disabled:opacity-60")}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
          {params.page > 1 ? (
            <Link
              href={moderationHref({ ...params, page: Math.min(params.page - 1, totalPages) })}
              className={secondaryButtonClass}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Previous
            </Link>
          ) : (
            <span />
          )}
          <p className="text-sm text-muted-foreground" aria-current="page">
            Page {formatCount(params.page)} of {formatCount(totalPages)}
          </p>
          {params.page < totalPages ? (
            <Link href={moderationHref({ ...params, page: params.page + 1 })} className={secondaryButtonClass}>
              Next
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

/** Search box that updates `?q=` a moment after typing stops; a new search starts on page 1. */
function ModerationSearch({ status, q, pending }: { status: StatusFilter; q: string; pending: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(q);
  const [seenQ, setSeenQ] = useState(q);
  // Back/forward or a tab change can set a new query in the URL: show it in the box.
  if (q !== seenQ) {
    setSeenQ(q);
    setValue(q);
  }

  const query = value.trim();
  useEffect(() => {
    if (query === q) return;
    const timer = setTimeout(
      () => router.replace(moderationHref({ status, q: query, page: 1 }), { scroll: false }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [query, q, status, router]);

  return (
    <form role="search" onSubmit={(event) => event.preventDefault()} className="relative w-full sm:w-72">
      <label>
        <span className="sr-only">Search boxes</span>
        {pending ? (
          <LoaderCircle
            className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : (
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        )}
        <input
          type="search"
          value={value}
          maxLength={MAX_QUERY_LENGTH}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search by name or link"
          className={cn(adminInputClass, "pl-10")}
        />
      </label>
    </form>
  );
}

function EditRow({
  box,
  busy,
  onCancel,
  onSave,
}: {
  box: AdminBox;
  busy: boolean;
  onCancel: () => void;
  onSave: (values: EditValues) => Promise<EditErrors | null>;
}) {
  const ids = useId();
  const [name, setName] = useState(box.name);
  const [url, setUrl] = useState(box.websiteUrl);
  const [tagline, setTagline] = useState(box.tagline ?? "");
  const [description, setDescription] = useState(box.description ?? "");
  const [errors, setErrors] = useState<EditErrors>({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const local: EditErrors = {
      name: boxNameError(name),
      url: boxUrlError(url),
      tagline: boxTextError(tagline, MAX_BOX_TAGLINE_LENGTH, "tagline"),
      description: boxTextError(description, MAX_BOX_DESCRIPTION_LENGTH, "description"),
    };
    if (hasFieldError(local)) return setErrors(local);
    setErrors({});
    const failure = await onSave({
      name: name.trim(),
      websiteUrl: url.trim(),
      tagline: normalizeBoxText(tagline),
      description: normalizeBoxText(description),
    });
    // A form-wide failure is shown above the list.
    if (failure && hasFieldError(failure)) setErrors({ ...failure, form: undefined });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-wrap items-start gap-3">
      <div className="flex-[1_1_200px]">
        <label htmlFor={`${ids}-name`} className="mb-1.5 block text-sm font-semibold">
          Name
        </label>
        <input
          id={`${ids}-name`}
          value={name}
          maxLength={MAX_BOX_NAME_LENGTH}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${ids}-name-error` : undefined}
          onChange={(event) => setName(event.target.value)}
          className={adminInputClass}
        />
        {errors.name && (
          <p id={`${ids}-name-error`} className="mt-1.5 text-sm text-destructive">
            {errors.name}
          </p>
        )}
      </div>
      <div className="flex-[2_1_260px]">
        <label htmlFor={`${ids}-url`} className="mb-1.5 block text-sm font-semibold">
          Website URL
        </label>
        <input
          id={`${ids}-url`}
          type="url"
          value={url}
          aria-invalid={errors.url ? true : undefined}
          aria-describedby={errors.url ? `${ids}-url-error` : undefined}
          onChange={(event) => setUrl(event.target.value)}
          className={adminInputClass}
        />
        {errors.url && (
          <p id={`${ids}-url-error`} className="mt-1.5 text-sm text-destructive">
            {errors.url}
          </p>
        )}
      </div>
      <div className="basis-full">
        <label htmlFor={`${ids}-tagline`} className="mb-1.5 block text-sm font-semibold">
          Tagline <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id={`${ids}-tagline`}
          value={tagline}
          maxLength={MAX_BOX_TAGLINE_LENGTH}
          aria-invalid={errors.tagline ? true : undefined}
          aria-describedby={errors.tagline ? `${ids}-tagline-error` : undefined}
          onChange={(event) => setTagline(event.target.value)}
          className={adminInputClass}
        />
        {errors.tagline && (
          <p id={`${ids}-tagline-error`} className="mt-1.5 text-sm text-destructive">
            {errors.tagline}
          </p>
        )}
      </div>
      <div className="basis-full">
        <label htmlFor={`${ids}-description`} className="mb-1.5 block text-sm font-semibold">
          Description <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id={`${ids}-description`}
          rows={3}
          value={description}
          maxLength={MAX_BOX_DESCRIPTION_LENGTH}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${ids}-description-error` : undefined}
          onChange={(event) => setDescription(event.target.value)}
          className={cn(adminInputClass, "h-auto resize-none py-2.5")}
        />
        {errors.description && (
          <p id={`${ids}-description-error`} className="mt-1.5 text-sm text-destructive">
            {errors.description}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={cn(primaryButtonClass, "h-11 disabled:opacity-60")}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" disabled={busy} onClick={onCancel} className={cn(secondaryButtonClass, "h-11")}>
          Cancel
        </button>
      </div>
    </form>
  );
}
