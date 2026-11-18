import { ArticleList, ARTICLES_PAGE_SIZE } from "@/components/article-list";
import { parseDirectoryParams } from "@/components/box-directory";
import { LoadError } from "@/components/load-error";
import { api, type ArticleSummary, type Paged } from "@/lib/api";
import { loadErrorMessage } from "@/lib/load-error-message";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Loads one page of published articles at request time. Render inside `<Suspense>`. */
export async function ArticleResults({ searchParams }: Props) {
  const { page } = parseDirectoryParams(await searchParams);

  let result: Paged<ArticleSummary>;
  try {
    result = await api.listArticles({ page, pageSize: ARTICLES_PAGE_SIZE });
  } catch (error) {
    console.error("Failed to load articles", error);
    return <LoadError title="The articles could not be loaded" message={loadErrorMessage(error)} />;
  }

  return <ArticleList result={result} />;
}
