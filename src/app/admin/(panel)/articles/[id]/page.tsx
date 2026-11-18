import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleEditor } from "@/components/admin/article-editor";
import { adminArticles, getAdminArticle } from "@/lib/mock-admin";

export function generateStaticParams() {
  return adminArticles.map((article) => ({ id: article.id }));
}

export const metadata: Metadata = { title: "Edit article" };

export default async function EditArticlePage(props: PageProps<"/admin/articles/[id]">) {
  const { id } = await props.params;
  const article = getAdminArticle(id);
  if (!article) notFound();
  return <ArticleEditor key={article.id} article={article} />;
}
