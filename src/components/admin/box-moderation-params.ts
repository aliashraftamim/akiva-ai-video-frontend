import { parseDirectoryParams } from "@/components/box-directory";
import type { BoxStatus } from "@/lib/api";

export type StatusFilter = BoxStatus | "ALL";

/** Status tabs in display order; the first one is the default. */
export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

const DEFAULT_FILTER: StatusFilter = "PENDING";

export type ModerationParams = { status: StatusFilter; q: string; page: number };

type RawSearchParams = Record<string, string | string[] | undefined>;

/** Reads `?status=`, `?q=` and `?page=`; anything invalid falls back to the defaults. */
export function parseModerationParams(searchParams: RawSearchParams): ModerationParams {
  const raw = Array.isArray(searchParams.status) ? searchParams.status[0] : searchParams.status;
  const status = STATUS_FILTERS.find((filter) => filter.value === raw)?.value ?? DEFAULT_FILTER;
  return { status, ...parseDirectoryParams(searchParams) };
}

/** `/admin/boxes` URL for the given tab, search and page; defaults are left out. */
export function moderationHref({ status, q, page }: ModerationParams) {
  const params = new URLSearchParams();
  if (status !== DEFAULT_FILTER) params.set("status", status);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/admin/boxes?${search}` : "/admin/boxes";
}
