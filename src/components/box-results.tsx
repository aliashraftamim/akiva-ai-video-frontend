import { BoxDirectory, parseDirectoryParams } from "@/components/box-directory";
import { BoxDirectoryError } from "@/components/box-directory-error";
import { api, isApiError, type Paged, type PublicBox } from "@/lib/api";

/** Boxes per page; a multiple of 2, 3 and 4 so the grid rows fill up. */
export const DIRECTORY_PAGE_SIZE = 24;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Loads one page of approved boxes from the API at request time. Render inside `<Suspense>`. */
export async function BoxResults({ searchParams }: Props) {
  const { q, page } = parseDirectoryParams(await searchParams);

  let result: Paged<PublicBox>;
  try {
    result = await api.listBoxes({ q: q || undefined, page, pageSize: DIRECTORY_PAGE_SIZE });
  } catch (error) {
    console.error("Failed to load boxes", error);
    const message =
      isApiError(error) && error.isRateLimited
        ? "Too many requests right now. Wait a moment and try again."
        : "Something went wrong on our side. Please try again.";
    return <BoxDirectoryError message={message} />;
  }

  return <BoxDirectory result={result} q={q} />;
}
