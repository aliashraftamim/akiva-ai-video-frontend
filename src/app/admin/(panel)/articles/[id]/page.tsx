import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminArticleEdit, AdminArticleEditSkeleton } from "@/components/admin/admin-article-loaders";

export const metadata: Metadata = { title: "Edit article" };

export default function EditArticlePage(props: PageProps<"/admin/articles/[id]">) {
  return (
    <Suspense fallback={<AdminArticleEditSkeleton />}>
      <AdminArticleEdit params={props.params} />
    </Suspense>
  );
}
