import { BoxModeration } from "@/components/admin/box-moderation";
import { parseModerationParams } from "@/components/admin/box-moderation-params";
import { LoadError } from "@/components/load-error";
import { adminFetchInit } from "@/lib/admin-request";
import { api, type AdminBoxPage } from "@/lib/api";
import { adminLoadErrorMessage } from "@/lib/load-error-message";

/** Boxes per page in the moderation list (the API maximum). */
export const MODERATION_PAGE_SIZE = 50;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Loads one page of boxes for moderation at request time. Render inside `<Suspense>`. */
export async function AdminBoxResults({ searchParams }: Props) {
  const params = parseModerationParams(await searchParams);

  let result: AdminBoxPage;
  try {
    result = await api.admin.listBoxes(
      {
        status: params.status === "ALL" ? undefined : params.status,
        q: params.q || undefined,
        page: params.page,
        pageSize: MODERATION_PAGE_SIZE,
      },
      await adminFetchInit(),
    );
  } catch (error) {
    console.error("Failed to load admin boxes", error);
    return (
      <div className="mt-8">
        <LoadError title="The boxes could not be loaded" message={adminLoadErrorMessage(error)} />
      </div>
    );
  }

  return <BoxModeration result={result} params={params} />;
}

/** Placeholder rows shown while the boxes load. */
export function AdminBoxResultsSkeleton() {
  return (
    <div role="status" aria-label="Loading boxes" className="mt-8">
      <div className="h-11 w-full max-w-sm animate-pulse rounded-xl bg-muted" />
      <ul aria-hidden="true" className="mt-5 divide-y overflow-hidden rounded-2xl border bg-card">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex items-center gap-4 px-5 py-4">
            <div className="aspect-video w-28 flex-none animate-pulse rounded-lg bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
