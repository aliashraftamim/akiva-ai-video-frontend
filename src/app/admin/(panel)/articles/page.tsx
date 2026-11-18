import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ArticleList } from "@/components/admin/article-list";
import { primaryButtonClass } from "@/components/admin/styles";
import { adminArticles } from "@/lib/mock-admin";

export const metadata: Metadata = { title: "Articles" };

export default function AdminArticlesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
      <AdminPageHeader
        title="Articles"
        description="Write, paste or upload articles. Only published ones appear on the site."
        actions={
          <Link href="/admin/articles/new" className={primaryButtonClass}>
            <Plus className="size-4" aria-hidden="true" />
            New article
          </Link>
        }
      />
      <ArticleList initialArticles={adminArticles} />
    </main>
  );
}
